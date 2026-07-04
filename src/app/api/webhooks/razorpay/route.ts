// src/app/api/webhooks/razorpay/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyWebhookSignature } from '@/lib/integrations/razorpay'
import { sendRefundEmail } from '@/lib/integrations/email'
import { sendRefundNotification } from '@/lib/integrations/whatsapp'

// Razorpay sends webhooks for events like payment.captured, payment.failed,
// refund.processed, etc. Configure this URL in Razorpay Dashboard → Webhooks.
export async function POST(req: NextRequest) {
  const body = await req.text()
  const signature = req.headers.get('x-razorpay-signature') ?? ''

  const isValid = verifyWebhookSignature(body, signature)
  if (!isValid) {
    return NextResponse.json({ error: 'Invalid webhook signature' }, { status: 400 })
  }

  const event = JSON.parse(body)

  try {
    switch (event.event) {
      case 'payment.captured': {
        const payment = event.payload.payment.entity
        const orderId = payment.notes?.order_id
        if (orderId) {
          await prisma.order.updateMany({
            where: { id: orderId, paymentStatus: { not: 'PAID' } },
            data: { paymentStatus: 'PAID', razorpayPaymentId: payment.id },
          })
        }
        break
      }

      case 'payment.failed': {
        const payment = event.payload.payment.entity
        const orderId = payment.notes?.order_id
        if (orderId) {
          await prisma.order.updateMany({
            where: { id: orderId },
            data: { paymentStatus: 'FAILED' },
          })
          await prisma.orderStatusHistory.create({
            data: { orderId, status: 'PAYMENT_FAILED', note: payment.error_description ?? 'Payment failed' },
          })
        }
        break
      }

      case 'refund.processed': {
        const refund = event.payload.refund.entity
        const dbRefund = await prisma.refund.findFirst({
          where: { razorpayRefundId: refund.id },
          include: { order: { include: { user: true } } },
        })
        if (dbRefund) {
          await prisma.refund.update({
            where: { id: dbRefund.id },
            data: { status: 'COMPLETED', processedAt: new Date() },
          })

          const { order } = dbRefund
          if (order.user.email) {
            sendRefundEmail({
              to: order.user.email,
              customerName: order.user.name ?? 'Customer',
              orderNumber: order.orderNumber,
              amount: Number(dbRefund.amount),
              method: 'Original payment method',
              eta: '5-7 business days',
            }).catch(console.error)
          }
          sendRefundNotification(order.user.phone, {
            customerName: order.user.name ?? 'Customer',
            orderNumber: order.orderNumber,
            amount: Number(dbRefund.amount).toFixed(2),
            eta: '5-7 business days',
          }).catch(console.error)
        }
        break
      }

      case 'order.paid': {
        // Subscription/recurring payment confirmation
        break
      }

      default:
        console.log(`Unhandled Razorpay webhook event: ${event.event}`)
    }

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('Razorpay webhook processing error:', err)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
