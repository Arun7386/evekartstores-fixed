// src/lib/integrations/razorpay/index.ts
import Razorpay from 'razorpay'
import crypto from 'crypto'

export const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
})

// ─── Create Razorpay Order ───────────────────────────────────────
export async function createRazorpayOrder(params: {
  amount: number         // in paise (multiply ₹ × 100)
  currency?: string
  receipt: string        // your order ID
  notes?: Record<string, string>
}) {
  const order = await razorpay.orders.create({
    amount: Math.round(params.amount * 100), // convert ₹ to paise
    currency: params.currency ?? 'INR',
    receipt: params.receipt,
    notes: params.notes ?? {},
  })
  return order
}

// ─── Verify Payment Signature ────────────────────────────────────
export function verifyRazorpaySignature(params: {
  razorpayOrderId: string
  razorpayPaymentId: string
  razorpaySignature: string
}): boolean {
  const body = `${params.razorpayOrderId}|${params.razorpayPaymentId}`
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(body)
    .digest('hex')
  return expectedSignature === params.razorpaySignature
}

// ─── Fetch Payment Details ───────────────────────────────────────
export async function getPaymentDetails(paymentId: string) {
  return await razorpay.payments.fetch(paymentId)
}

// ─── Initiate Refund ─────────────────────────────────────────────
export async function initiateRefund(params: {
  paymentId: string
  amount?: number   // partial refund in paise; omit for full refund
  notes?: Record<string, string>
}) {
  const refundData: Record<string, unknown> = {
    speed: 'optimum',
    notes: params.notes ?? {},
  }
  if (params.amount) refundData.amount = Math.round(params.amount * 100)
  return await razorpay.payments.refund(params.paymentId, refundData as Parameters<typeof razorpay.payments.refund>[1])
}

// ─── Create Subscription (for recurring orders) ──────────────────
export async function createRazorpaySubscription(params: {
  planId: string
  totalCount: number
  customerId?: string
  notes?: Record<string, string>
}) {
  return await razorpay.subscriptions.create({
    plan_id: params.planId,
    total_count: params.totalCount,
    customer_notify: 1,
    notes: params.notes ?? {},
  })
}

// ─── Create Payment Link (for WhatsApp orders) ───────────────────
export async function createPaymentLink(params: {
  amount: number
  description: string
  customerName: string
  customerPhone: string
  customerEmail?: string
  orderId: string
  expireBy?: number // unix timestamp
}) {
  return await razorpay.paymentLink.create({
    amount: Math.round(params.amount * 100),
    currency: 'INR',
    description: params.description,
    customer: {
      name: params.customerName,
      contact: params.customerPhone,
      email: params.customerEmail,
    },
    notify: { sms: true, email: !!params.customerEmail },
    reminder_enable: true,
    notes: { order_id: params.orderId },
    expire_by: params.expireBy,
    callback_url: `${process.env.NEXT_PUBLIC_APP_URL}/payment/success`,
    callback_method: 'get',
  })
}

// ─── GST Tax Calculation ─────────────────────────────────────────
export function calculateGST(price: number, gstRate: number) {
  const gstAmount = (price * gstRate) / (100 + gstRate)
  const basePrice = price - gstAmount
  return {
    basePrice: parseFloat(basePrice.toFixed(2)),
    gstAmount: parseFloat(gstAmount.toFixed(2)),
    totalPrice: price,
    gstRate,
    cgst: parseFloat((gstAmount / 2).toFixed(2)),
    sgst: parseFloat((gstAmount / 2).toFixed(2)),
    igst: 0, // 0 for intra-state, use gstAmount for inter-state
  }
}

// ─── Verify Webhook Signature ────────────────────────────────────
export function verifyWebhookSignature(body: string, signature: string): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
    .update(body)
    .digest('hex')
  return expectedSignature === signature
}
