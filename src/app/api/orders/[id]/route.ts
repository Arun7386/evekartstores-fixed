// src/app/api/orders/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { initiateRefund } from '@/lib/integrations/razorpay'
import { createShiprocketOrder, assignBestCourier, cancelShiprocketOrder } from '@/lib/integrations/shiprocket'
import { sendShippedEmail } from '@/lib/integrations/email'
import { sendShippedNotification } from '@/lib/integrations/whatsapp'
import { format, addDays } from 'date-fns'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

function isAdmin(req: NextRequest): boolean {
  const user = verifyToken(req)
  return !!user && ADMIN_ROLES.includes(user.role)
}

function isOwner(req: NextRequest, userId: string): boolean {
  const user = verifyToken(req)
  return !!user && user.userId === userId
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }] },
    include: {
      user: { select: { name: true, phone: true, email: true } },
      address: true,
      items: { include: { product: true, review: true } },
      statusHistory: { orderBy: { createdAt: 'asc' } },
      refund: true,
    },
  })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  // Allow: the admin team, OR the customer who placed this order.
  // Block: everyone else (prevents enumeration of other customers' orders).
  if (!isAdmin(req) && !isOwner(req, order.userId)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  return NextResponse.json({ order })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const { id } = await params
  const { action, data } = await req.json()

  const order = await prisma.order.findUnique({
    where: { id },
    include: { user: true, address: true, items: { include: { product: true } } },
  })
  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  switch (action) {
    // ─── Update fulfillment status ──────────────────────────────
    case 'update_status': {
      const updated = await prisma.order.update({
        where: { id },
        data: {
          fulfillmentStatus: data.status,
          ...(data.status === 'DELIVERED' && { deliveredAt: new Date() }),
          statusHistory: {
            create: { status: data.status, note: data.note ?? '', createdBy: data.staffId },
          },
        },
      })
      return NextResponse.json({ success: true, order: updated })
    }

    // ─── Push to Shiprocket ─────────────────────────────────────
    case 'ship': {
      const totalWeight = order.items.reduce((sum, item) => {
        return sum + (item.product.weight ? Number(item.product.weight) : 0.5) * item.quantity
      }, 0)

      const srOrder = await createShiprocketOrder({
        orderId: order.orderNumber,
        orderDate: format(order.createdAt, 'yyyy-MM-dd HH:mm'),
        pickupLocation: 'Primary',
        customer: {
          name: order.user.name ?? 'Customer',
          email: order.user.email ?? '',
          phone: order.user.phone,
        },
        address: {
          line1: order.address.line1,
          city: order.address.city,
          state: order.address.state,
          pincode: order.address.pincode,
        },
        items: order.items.map(i => ({
          name: i.title, sku: i.sku, units: i.quantity, sellingPrice: Number(i.unitPrice),
        })),
        paymentMethod: order.paymentMethod === 'COD' ? 'COD' : 'Prepaid',
        codAmount: order.paymentMethod === 'COD' ? Number(order.grandTotal) : undefined,
        weight: Math.max(totalWeight, 0.1),
        subTotal: Number(order.subtotal),
      })

      const awbRes = await assignBestCourier(srOrder.shipment_id)
      const awb = awbRes.response?.data?.awb_code
      const courier = awbRes.response?.data?.courier_name
      const trackingUrl = `${process.env.NEXT_PUBLIC_APP_URL}/track/${awb}`
      const eta = format(addDays(new Date(), 5), 'dd MMM yyyy')

      await prisma.order.update({
        where: { id },
        data: {
          shiprocketOrderId: String(srOrder.order_id),
          shiprocketShipmentId: String(srOrder.shipment_id),
          awbCode: awb,
          courier,
          trackingUrl,
          estimatedDelivery: addDays(new Date(), 5),
          fulfillmentStatus: 'SHIPPED',
          statusHistory: {
            create: { status: 'SHIPPED', note: `Shipped via ${courier}, AWB: ${awb}` },
          },
        },
      })

      // Notifications
      if (order.user.email) {
        sendShippedEmail({
          to: order.user.email,
          customerName: order.user.name ?? 'Customer',
          orderNumber: order.orderNumber,
          courier: courier ?? '',
          awb: awb ?? '',
          trackingUrl,
        }).catch(console.error)
      }
      sendShippedNotification(order.user.phone, {
        customerName: order.user.name ?? 'Customer',
        orderNumber: order.orderNumber,
        courier: courier ?? '',
        awb: awb ?? '',
        trackingUrl,
      }).catch(console.error)

      return NextResponse.json({ success: true, awb, courier, trackingUrl, eta })
    }

    // ─── Cancel Order ───────────────────────────────────────────
    case 'cancel': {
      if (['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(order.fulfillmentStatus)) {
        return NextResponse.json({ error: 'Cannot cancel a shipped order' }, { status: 400 })
      }

      // Restore stock
      for (const item of order.items) {
        await prisma.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity }, salesCount: { decrement: item.quantity } },
        })
      }

      // Cancel in Shiprocket if pushed
      if (order.shiprocketOrderId) {
        cancelShiprocketOrder([parseInt(order.shiprocketOrderId)]).catch(console.error)
      }

      // Auto refund if paid via Razorpay
      if (order.paymentStatus === 'PAID' && order.razorpayPaymentId) {
        const refund = await initiateRefund({ paymentId: order.razorpayPaymentId })
        await prisma.refund.create({
          data: {
            orderId: id,
            amount: order.grandTotal,
            reason: data.reason ?? 'Order cancelled',
            status: 'PROCESSING',
            razorpayRefundId: refund.id,
          },
        })
        await prisma.order.update({
          where: { id },
          data: { paymentStatus: 'REFUNDED', fulfillmentStatus: 'CANCELLED', cancelledAt: new Date(), cancelReason: data.reason },
        })
      } else {
        await prisma.order.update({
          where: { id },
          data: { fulfillmentStatus: 'CANCELLED', cancelledAt: new Date(), cancelReason: data.reason },
        })
      }

      await prisma.orderStatusHistory.create({
        data: { orderId: id, status: 'CANCELLED', note: data.reason ?? 'Cancelled by admin' },
      })

      return NextResponse.json({ success: true })
    }

    default:
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  }
}
