// src/app/api/payment/verify/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyRazorpaySignature } from '@/lib/integrations/razorpay'
import { createShiprocketOrder, assignBestCourier } from '@/lib/integrations/shiprocket'
import { sendOrderConfirmationEmail } from '@/lib/integrations/email'
import { sendOrderConfirmation } from '@/lib/integrations/whatsapp'
import { addDays, format } from 'date-fns'

export async function POST(req: NextRequest) {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature, orderId } = await req.json()

    // ─── Verify Signature ─────────────────────────────────────────
    const isValid = verifyRazorpaySignature({ razorpayOrderId, razorpayPaymentId, razorpaySignature })
    if (!isValid) return NextResponse.json({ error: 'Invalid payment signature' }, { status: 400 })

    // ─── Update Order ─────────────────────────────────────────────
    const order = await prisma.order.update({
      where: { id: orderId },
      data: {
        paymentStatus: 'PAID',
        razorpayPaymentId,
        razorpaySignature,
        statusHistory: {
          create: { status: 'Payment Received', note: `Razorpay payment ${razorpayPaymentId}` },
        },
      },
      include: {
        items: { include: { product: true } },
        address: true,
        user: true,
      },
    })

    // ─── Push to Shiprocket ───────────────────────────────────────
    try {
      const totalWeight = order.items.reduce((sum, item) => {
        const w = item.product.weight ? Number(item.product.weight) : 0.5
        return sum + w * item.quantity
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
          line2: order.address.line2 ?? undefined,
          city: order.address.city,
          state: order.address.state,
          pincode: order.address.pincode,
        },
        items: order.items.map(item => ({
          name: item.title,
          sku: item.sku,
          units: item.quantity,
          sellingPrice: Number(item.unitPrice),
          tax: Number(item.gstAmount),
          hsnCode: item.product.hsnCode ?? undefined,
        })),
        paymentMethod: 'Prepaid',
        weight: Math.max(totalWeight, 0.1),
        subTotal: Number(order.subtotal),
        discount: Number(order.couponDiscount),
        shippingCharge: Number(order.shippingCharge),
      })

      if (srOrder.shipment_id) {
        const awbRes = await assignBestCourier(srOrder.shipment_id)
        await prisma.order.update({
          where: { id: orderId },
          data: {
            shiprocketOrderId: String(srOrder.order_id),
            shiprocketShipmentId: String(srOrder.shipment_id),
            awbCode: awbRes.response?.data?.awb_code ?? null,
            courier: awbRes.response?.data?.courier_name ?? null,
            trackingUrl: `${process.env.NEXT_PUBLIC_APP_URL}/track/${awbRes.response?.data?.awb_code}`,
            estimatedDelivery: addDays(new Date(), 5),
            fulfillmentStatus: 'PROCESSING',
            statusHistory: {
              create: { status: 'Processing', note: 'Order sent to Shiprocket' },
            },
          },
        })
      }
    } catch (srErr) {
      console.error('Shiprocket error (non-fatal):', srErr)
    }

    // ─── Generate Invoice Number ──────────────────────────────────
    const invoiceNumber = `INV-${order.orderNumber}`
    await prisma.order.update({
      where: { id: orderId },
      data: { invoiceNumber },
    })

    // ─── Send Notifications ───────────────────────────────────────
    const eta = format(addDays(new Date(), 5), 'dd MMM yyyy')

    // Email
    if (order.user.email) {
      sendOrderConfirmationEmail({
        to: order.user.email,
        customerName: order.user.name ?? 'Customer',
        orderNumber: order.orderNumber,
        items: order.items.map(i => ({
          title: i.title,
          quantity: i.quantity,
          price: Number(i.unitPrice),
          image: i.image,
        })),
        subtotal: Number(order.subtotal),
        discount: Number(order.couponDiscount),
        gst: Number(order.gstAmount),
        shipping: Number(order.shippingCharge),
        total: Number(order.grandTotal),
        address: `${order.address.line1}, ${order.address.city} - ${order.address.pincode}`,
        paymentMethod: 'Razorpay',
        estimatedDelivery: eta,
      }).catch(console.error)
    }

    // WhatsApp
    sendOrderConfirmation(order.user.phone, {
      customerName: order.user.name ?? 'Customer',
      orderId: order.id,
      orderNumber: order.orderNumber,
      total: Number(order.grandTotal).toFixed(2),
      itemCount: order.items.length,
      estimatedDelivery: eta,
    }).catch(console.error)

    // Loyalty Points (+1 point per ₹10 spent)
    const pointsEarned = Math.floor(Number(order.grandTotal) / 10)
    await prisma.user.update({
      where: { id: order.userId },
      data: { loyaltyPoints: { increment: pointsEarned } },
    })
    await prisma.loyaltyHistory.create({
      data: {
        userId: order.userId,
        points: pointsEarned,
        reason: `Order ${order.orderNumber} placed`,
        orderId: order.id,
      },
    })

    return NextResponse.json({ success: true, orderNumber: order.orderNumber })
  } catch (err) {
    console.error('Verify payment error:', err)
    return NextResponse.json({ error: 'Payment verification failed' }, { status: 500 })
  }
}
