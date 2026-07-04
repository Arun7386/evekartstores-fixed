// src/lib/integrations/whatsapp/index.ts
import axios from 'axios'

const WA_URL = `${process.env.WHATSAPP_API_URL}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`
const headers = {
  Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
  'Content-Type': 'application/json',
}

async function sendMessage(to: string, payload: Record<string, unknown>) {
  try {
    const phone = to.startsWith('+91') ? to.replace('+', '') : `91${to.replace(/^0/, '')}`
    await axios.post(WA_URL, { messaging_product: 'whatsapp', to: phone, ...payload }, { headers })
  } catch (err: unknown) {
    const error = err as { response?: { data: unknown } }
    console.error('WhatsApp send error:', error.response?.data)
  }
}

// ─── OTP Login ───────────────────────────────────────────────────
export async function sendOTP(phone: string, otp: string) {
  await sendMessage(phone, {
    type: 'template',
    template: {
      name: 'otp_login',
      language: { code: 'en' },
      components: [{ type: 'body', parameters: [{ type: 'text', text: otp }] }],
    },
  })
}

// ─── Order Confirmation ───────────────────────────────────────────
export async function sendOrderConfirmation(phone: string, params: {
  customerName: string
  orderId: string
  orderNumber: string
  total: string
  itemCount: number
  estimatedDelivery: string
}) {
  await sendMessage(phone, {
    type: 'template',
    template: {
      name: 'order_confirmation',
      language: { code: 'en' },
      components: [{
        type: 'body',
        parameters: [
          { type: 'text', text: params.customerName },
          { type: 'text', text: params.orderNumber },
          { type: 'text', text: `₹${params.total}` },
          { type: 'text', text: String(params.itemCount) },
          { type: 'text', text: params.estimatedDelivery },
        ],
      }],
    },
  })
}

// ─── Shipped Notification ─────────────────────────────────────────
export async function sendShippedNotification(phone: string, params: {
  customerName: string
  orderNumber: string
  courier: string
  awb: string
  trackingUrl: string
}) {
  await sendMessage(phone, {
    type: 'template',
    template: {
      name: 'order_shipped',
      language: { code: 'en' },
      components: [{
        type: 'body',
        parameters: [
          { type: 'text', text: params.customerName },
          { type: 'text', text: params.orderNumber },
          { type: 'text', text: params.courier },
          { type: 'text', text: params.awb },
          { type: 'text', text: params.trackingUrl },
        ],
      }],
    },
  })
}

// ─── Delivered ────────────────────────────────────────────────────
export async function sendDeliveredNotification(phone: string, params: {
  customerName: string
  orderNumber: string
  reviewUrl: string
}) {
  await sendMessage(phone, {
    type: 'template',
    template: {
      name: 'order_delivered',
      language: { code: 'en' },
      components: [{
        type: 'body',
        parameters: [
          { type: 'text', text: params.customerName },
          { type: 'text', text: params.orderNumber },
          { type: 'text', text: params.reviewUrl },
        ],
      }],
    },
  })
}

// ─── Abandoned Cart Recovery ──────────────────────────────────────
export async function sendAbandonedCart(phone: string, params: {
  customerName: string
  productTitle: string
  cartUrl: string
  couponCode?: string
}) {
  await sendMessage(phone, {
    type: 'template',
    template: {
      name: 'abandoned_cart',
      language: { code: 'en' },
      components: [{
        type: 'body',
        parameters: [
          { type: 'text', text: params.customerName },
          { type: 'text', text: params.productTitle },
          { type: 'text', text: params.couponCode ?? 'SAVE10' },
          { type: 'text', text: params.cartUrl },
        ],
      }],
    },
  })
}

// ─── Restock Alert ────────────────────────────────────────────────
export async function sendRestockAlert(phone: string, params: {
  customerName: string
  productTitle: string
  productUrl: string
}) {
  await sendMessage(phone, {
    type: 'template',
    template: {
      name: 'restock_alert',
      language: { code: 'en' },
      components: [{
        type: 'body',
        parameters: [
          { type: 'text', text: params.customerName },
          { type: 'text', text: params.productTitle },
          { type: 'text', text: params.productUrl },
        ],
      }],
    },
  })
}

// ─── Refund Processed ────────────────────────────────────────────
export async function sendRefundNotification(phone: string, params: {
  customerName: string
  orderNumber: string
  amount: string
  eta: string
}) {
  await sendMessage(phone, {
    type: 'template',
    template: {
      name: 'refund_processed',
      language: { code: 'en' },
      components: [{
        type: 'body',
        parameters: [
          { type: 'text', text: params.customerName },
          { type: 'text', text: params.orderNumber },
          { type: 'text', text: `₹${params.amount}` },
          { type: 'text', text: params.eta },
        ],
      }],
    },
  })
}

// ─── Custom Text (for admin messages) ────────────────────────────
export async function sendTextMessage(phone: string, text: string) {
  await sendMessage(phone, { type: 'text', text: { body: text, preview_url: false } })
}

// ─── Webhook Verification ─────────────────────────────────────────
export function verifyWebhook(mode: string, token: string, challenge: string) {
  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    return challenge
  }
  return null
}
