// src/lib/integrations/email/index.ts
import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
})

async function sendEmail(to: string, subject: string, html: string, attachments?: nodemailer.Attachment[]) {
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject,
    html,
    attachments,
  })
}

// ─── Shared Email Layout ──────────────────────────────────────────
function layout(content: string) {
  return `
  <!DOCTYPE html><html><head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;background:#f4f4f4;color:#1a1a1a}
    .wrap{max-width:600px;margin:32px auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e0e0e0}
    .header{background:#6C47FF;padding:28px 32px;text-align:center}
    .header h1{color:#fff;font-size:22px;letter-spacing:-0.5px}
    .header p{color:rgba(255,255,255,.75);font-size:12px;margin-top:4px}
    .body{padding:32px}
    .footer{background:#f9f9f7;padding:20px 32px;text-align:center;font-size:11px;color:#888;border-top:1px solid #e0e0e0}
    .btn{display:inline-block;background:#6C47FF;color:#fff;padding:12px 28px;border-radius:8px;text-decoration:none;font-size:14px;font-weight:600;margin:20px 0}
    .order-box{background:#f9f9f7;border-radius:8px;padding:20px;margin:16px 0}
    .row{display:flex;justify-content:space-between;padding:6px 0;font-size:13px;border-bottom:1px solid #e8e8e8}
    .row:last-child{border-bottom:none;font-weight:600;font-size:14px}
    .pill{display:inline-block;background:#6C47FF18;color:#6C47FF;padding:3px 10px;border-radius:10px;font-size:11px;font-weight:600}
    h2{font-size:18px;margin-bottom:8px}
    p{font-size:13px;line-height:1.7;color:#444;margin-bottom:10px}
  </style></head><body>
  <div class="wrap">
    <div class="header"><h1>EveKart Stores</h1><p>evekartstores.com</p></div>
    <div class="body">${content}</div>
    <div class="footer">
      EveKart Stores · Mumbai, Maharashtra, India<br>
      GSTIN: ${process.env.STORE_GSTIN} · ${process.env.STORE_EMAIL}<br><br>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/unsubscribe" style="color:#888">Unsubscribe</a>
    </div>
  </div></body></html>`
}

// ─── Order Confirmation Email ─────────────────────────────────────
export async function sendOrderConfirmationEmail(params: {
  to: string
  customerName: string
  orderNumber: string
  items: Array<{ title: string; quantity: number; price: number; image: string }>
  subtotal: number
  discount: number
  gst: number
  shipping: number
  total: number
  address: string
  paymentMethod: string
  estimatedDelivery: string
  invoiceUrl?: string
}) {
  const itemRows = params.items.map(i => `
    <div style="display:flex;gap:12px;padding:10px 0;border-bottom:1px solid #e8e8e8">
      <img src="${i.image}" width="60" height="60" style="border-radius:6px;object-fit:cover">
      <div style="flex:1"><p style="font-weight:600;margin-bottom:2px">${i.title}</p><p style="font-size:12px;color:#888">Qty: ${i.quantity}</p></div>
      <p style="font-weight:600">₹${(i.price * i.quantity).toLocaleString('en-IN')}</p>
    </div>`).join('')

  const html = layout(`
    <h2>Order Confirmed! 🎉</h2>
    <p>Hey ${params.customerName}, thank you for your order. We're getting it ready for you!</p>
    <p><strong>Order #${params.orderNumber}</strong> &nbsp; <span class="pill">Confirmed</span></p>
    <div class="order-box">
      ${itemRows}
      <div style="margin-top:12px">
        <div class="row"><span>Subtotal</span><span>₹${params.subtotal.toLocaleString('en-IN')}</span></div>
        ${params.discount > 0 ? `<div class="row"><span>Discount</span><span style="color:#00C9A7">-₹${params.discount.toLocaleString('en-IN')}</span></div>` : ''}
        <div class="row"><span>GST</span><span>₹${params.gst.toLocaleString('en-IN')}</span></div>
        <div class="row"><span>Shipping</span><span>${params.shipping === 0 ? 'FREE' : `₹${params.shipping}`}</span></div>
        <div class="row"><span>Total Paid</span><span>₹${params.total.toLocaleString('en-IN')}</span></div>
      </div>
    </div>
    <p><strong>Delivery to:</strong> ${params.address}</p>
    <p><strong>Payment:</strong> ${params.paymentMethod} &nbsp; <strong>Expected by:</strong> ${params.estimatedDelivery}</p>
    <a class="btn" href="${process.env.NEXT_PUBLIC_APP_URL}/account/orders">Track Your Order</a>
    ${params.invoiceUrl ? `<p><a href="${params.invoiceUrl}" style="color:#6C47FF">Download GST Invoice</a></p>` : ''}
  `)

  await sendEmail(params.to, `Order Confirmed — #${params.orderNumber} | EveKart Stores`, html)
}

// ─── Shipped Email ────────────────────────────────────────────────
export async function sendShippedEmail(params: {
  to: string
  customerName: string
  orderNumber: string
  courier: string
  awb: string
  trackingUrl: string
}) {
  const html = layout(`
    <h2>Your Order is on the Way! 🚚</h2>
    <p>Hey ${params.customerName}, great news! Your order #${params.orderNumber} has been shipped.</p>
    <div class="order-box">
      <div class="row"><span>Courier</span><span>${params.courier}</span></div>
      <div class="row"><span>AWB Number</span><span><strong>${params.awb}</strong></span></div>
    </div>
    <a class="btn" href="${params.trackingUrl}">Track Live</a>
    <p style="font-size:12px;color:#888">You can also track at: ${params.trackingUrl}</p>
  `)
  await sendEmail(params.to, `Order Shipped — #${params.orderNumber} | EveKart Stores`, html)
}

// ─── Delivered Email + Review Request ─────────────────────────────
export async function sendDeliveredEmail(params: {
  to: string
  customerName: string
  orderNumber: string
  items: Array<{ title: string; productId: string; image: string }>
}) {
  const reviewLinks = params.items.map(i => `
    <div style="display:flex;gap:12px;align-items:center;padding:8px 0;border-bottom:1px solid #e8e8e8">
      <img src="${i.image}" width="48" height="48" style="border-radius:6px;object-fit:cover">
      <span style="flex:1;font-size:13px">${i.title}</span>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/products/${i.productId}#review" style="color:#6C47FF;font-size:12px;font-weight:600">Write Review</a>
    </div>`).join('')

  const html = layout(`
    <h2>Delivered! ✅ How was it?</h2>
    <p>Hey ${params.customerName}, your order #${params.orderNumber} has been delivered. We hope you love it!</p>
    <p>Share your experience — it helps millions of shoppers make better choices:</p>
    <div class="order-box">${reviewLinks}</div>
    <p style="font-size:12px;color:#888">Reviews earn you 50 loyalty points each.</p>
    <a class="btn" href="${process.env.NEXT_PUBLIC_APP_URL}/account/orders">View Order</a>
  `)
  await sendEmail(params.to, `Delivered! How was your EveKart order? — #${params.orderNumber}`, html)
}

// ─── Abandoned Cart Email ─────────────────────────────────────────
export async function sendAbandonedCartEmail(params: {
  to: string
  customerName: string
  products: Array<{ title: string; price: number; image: string }>
  couponCode?: string
  cartUrl: string
}) {
  const items = params.products.slice(0, 3).map(p => `
    <div style="display:flex;gap:12px;padding:8px 0">
      <img src="${p.image}" width="56" height="56" style="border-radius:6px;object-fit:cover">
      <div><p style="font-weight:600;font-size:13px">${p.title}</p><p style="color:#6C47FF;font-weight:600">₹${p.price.toLocaleString('en-IN')}</p></div>
    </div>`).join('')

  const html = layout(`
    <h2>You left something behind 🛒</h2>
    <p>Hey ${params.customerName}, looks like you forgot these items in your cart:</p>
    <div class="order-box">${items}</div>
    ${params.couponCode ? `<p>Use code <strong>${params.couponCode}</strong> for an extra discount!</p>` : ''}
    <a class="btn" href="${params.cartUrl}">Complete Your Order</a>
  `)
  await sendEmail(params.to, `Don't forget your cart! | EveKart Stores`, html)
}

// ─── Welcome Email ────────────────────────────────────────────────
export async function sendWelcomeEmail(params: { to: string; customerName: string; referralCode: string }) {
  const html = layout(`
    <h2>Welcome to EveKart! 🎉</h2>
    <p>Hey ${params.customerName}, you're all set! Shop from 15 categories, 10,000+ products, and get them delivered to your door.</p>
    <div class="order-box">
      <p style="font-size:12px;color:#888;margin-bottom:4px">Your referral code</p>
      <p style="font-size:22px;font-weight:700;color:#6C47FF;letter-spacing:2px">${params.referralCode}</p>
      <p style="font-size:12px;color:#888;margin-top:4px">Share with friends and earn ₹100 when they place their first order!</p>
    </div>
    <a class="btn" href="${process.env.NEXT_PUBLIC_APP_URL}">Start Shopping</a>
  `)
  await sendEmail(params.to, `Welcome to EveKart Stores, ${params.customerName}!`, html)
}

// ─── Refund Processed ────────────────────────────────────────────
export async function sendRefundEmail(params: {
  to: string
  customerName: string
  orderNumber: string
  amount: number
  method: string
  eta: string
}) {
  const html = layout(`
    <h2>Refund Processed ✅</h2>
    <p>Hey ${params.customerName}, your refund for order #${params.orderNumber} has been processed.</p>
    <div class="order-box">
      <div class="row"><span>Refund Amount</span><span style="color:#00C9A7;font-weight:700">₹${params.amount.toLocaleString('en-IN')}</span></div>
      <div class="row"><span>Refund To</span><span>${params.method}</span></div>
      <div class="row"><span>Expected By</span><span>${params.eta}</span></div>
    </div>
    <p style="font-size:12px;color:#888">Refunds typically take 5–7 business days to appear in your account depending on your bank.</p>
  `)
  await sendEmail(params.to, `Refund of ₹${params.amount} processed — #${params.orderNumber}`, html)
}
