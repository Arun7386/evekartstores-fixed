// src/app/api/webhooks/shiprocket/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { sendDeliveredEmail } from '@/lib/integrations/email'
import { sendDeliveredNotification } from '@/lib/integrations/whatsapp'

// Shiprocket sends webhook updates on shipment status changes.
// Configure this URL in Shiprocket Dashboard → Settings → API → Webhooks.
// Shiprocket statuses: NEW, PICKUP SCHEDULED, PICKED UP, IN TRANSIT,
// OUT FOR DELIVERY, DELIVERED, RTO, CANCELLED, etc.

const STATUS_MAP: Record<string, string> = {
  'NEW': 'UNFULFILLED',
  'PICKUP SCHEDULED': 'PROCESSING',
  'PICKUP GENERATED': 'PROCESSING',
  'PICKED UP': 'SHIPPED',
  'IN TRANSIT': 'SHIPPED',
  'OUT FOR DELIVERY': 'OUT_FOR_DELIVERY',
  'DELIVERED': 'DELIVERED',
  'RTO INITIATED': 'RETURNED',
  'RTO DELIVERED': 'RETURNED',
  'CANCELLED': 'CANCELLED',
  'CANCELED': 'CANCELLED',
}

export async function POST(req: NextRequest) {
  // Verify webhook secret if Shiprocket sends one in headers
  const secret = req.headers.get('x-api-key')
  if (process.env.SHIPROCKET_WEBHOOK_SECRET && secret !== process.env.SHIPROCKET_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const payload = await req.json()
    const awb = payload.awb ?? payload.awb_code
    const currentStatus = payload.current_status ?? payload.shipment_status

    if (!awb) return NextResponse.json({ error: 'Missing AWB' }, { status: 400 })

    const order = await prisma.order.findFirst({
      where: { awbCode: awb },
      include: { user: true, items: { include: { product: true } } },
    })
    if (!order) return NextResponse.json({ error: 'Order not found for AWB' }, { status: 404 })

    const mappedStatus = STATUS_MAP[currentStatus?.toUpperCase()] ?? null
    if (!mappedStatus) {
      return NextResponse.json({ success: true, note: 'Status not mapped, ignored' })
    }

    // Avoid duplicate processing
    if (order.fulfillmentStatus === mappedStatus) {
      return NextResponse.json({ success: true, note: 'No status change' })
    }

    await prisma.order.update({
      where: { id: order.id },
      data: {
        fulfillmentStatus: mappedStatus as 'UNFULFILLED' | 'PROCESSING' | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'CANCELLED' | 'RETURNED' | 'RTO',
        ...(mappedStatus === 'DELIVERED' && { deliveredAt: new Date() }),
      },
    })

    await prisma.orderStatusHistory.create({
      data: { orderId: order.id, status: mappedStatus, note: `Shiprocket update: ${currentStatus}` },
    })

    // Trigger delivered notifications + review request
    if (mappedStatus === 'DELIVERED') {
      if (order.user.email) {
        sendDeliveredEmail({
          to: order.user.email,
          customerName: order.user.name ?? 'Customer',
          orderNumber: order.orderNumber,
          items: order.items.map(i => ({ title: i.title, productId: i.productId, image: i.image })),
        }).catch(console.error)
      }
      sendDeliveredNotification(order.user.phone, {
        customerName: order.user.name ?? 'Customer',
        orderNumber: order.orderNumber,
        reviewUrl: `${process.env.NEXT_PUBLIC_APP_URL}/account/orders`,
      }).catch(console.error)
    }

    return NextResponse.json({ success: true, updatedStatus: mappedStatus })
  } catch (err) {
    console.error('Shiprocket webhook error:', err)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
