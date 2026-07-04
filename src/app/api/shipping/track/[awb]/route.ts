// src/app/api/shipping/track/[awb]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { trackOrder } from '@/lib/integrations/shiprocket'
import { format, addDays } from 'date-fns'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ awb: string }> }) {
  const { awb } = await params

  const order = await prisma.order.findFirst({ where: { awbCode: awb } })
  if (!order) return NextResponse.json({ error: 'No order found for this AWB' }, { status: 404 })

  try {
    const srData = await trackOrder(awb)
    const trackingInfo = srData?.tracking_data

    const events = (trackingInfo?.shipment_track_activities ?? []).map((e: { date: string; activity: string; location?: string }) => ({
      status: e.activity, location: e.location, timestamp: e.date, description: e.activity,
    }))

    return NextResponse.json({
      tracking: {
        awb, courier: order.courier ?? 'Courier Partner',
        status: order.fulfillmentStatus,
        estimatedDelivery: order.estimatedDelivery ? format(order.estimatedDelivery, 'dd MMM yyyy') : format(addDays(new Date(), 3), 'dd MMM yyyy'),
        events: events.length > 0 ? events : [
          { status: 'CONFIRMED', description: 'Order Confirmed', timestamp: order.createdAt.toISOString() },
        ],
        orderNumber: order.orderNumber,
      },
    })
  } catch (err) {
    console.error('Tracking fetch error:', err)
    // Fallback to basic info from our DB
    return NextResponse.json({
      tracking: {
        awb, courier: order.courier ?? 'Courier Partner',
        status: order.fulfillmentStatus,
        estimatedDelivery: order.estimatedDelivery ? format(order.estimatedDelivery, 'dd MMM yyyy') : 'Calculating...',
        events: [{ status: order.fulfillmentStatus, description: `Order is ${order.fulfillmentStatus.toLowerCase().replace(/_/g,' ')}`, timestamp: order.updatedAt.toISOString() }],
        orderNumber: order.orderNumber,
      },
    })
  }
}
