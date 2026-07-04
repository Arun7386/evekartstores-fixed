// src/app/api/orders/[id]/invoice/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { format } from 'date-fns'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const caller = verifyToken(req)
  if (!caller) return NextResponse.json({ error: 'Login required to view invoices' }, { status: 401 })

  const { id } = await params

  const order = await prisma.order.findFirst({
    where: { OR: [{ id }, { orderNumber: id }] },
    include: {
      user: true,
      address: true,
      items: { include: { product: true } },
    },
  })

  if (!order) return NextResponse.json({ error: 'Order not found' }, { status: 404 })

  const isAdmin = ADMIN_ROLES.includes(caller.role)
  const isOwner = caller.userId === order.userId
  if (!isAdmin && !isOwner) return NextResponse.json({ error: 'Forbidden — you can only view your own invoices' }, { status: 403 })

  if (order.paymentStatus !== 'PAID') return NextResponse.json({ error: 'Invoice only for paid orders' }, { status: 400 })

  const invoiceDate = format(order.createdAt, 'dd MMM yyyy')
  const invoiceNum = order.invoiceNumber ?? `INV-${order.orderNumber}`

  // Build GST line items
  const lineItems = order.items.map(item => {
    const basePrice = (Number(item.unitPrice) * item.quantity) - Number(item.gstAmount)
    const cgst = Number(item.gstAmount) / 2
    const sgst = Number(item.gstAmount) / 2
    return { ...item, basePrice, cgst, sgst }
  })

  // Generate HTML invoice (in production, use jsPDF or Puppeteer)
  const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Invoice ${invoiceNum}</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: Arial, sans-serif; font-size: 12px; color: #1a1a1a; padding: 40px; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; }
  .logo { font-size: 22px; font-weight: 700; color: #6C47FF; }
  .store-info { font-size: 11px; color: #666; line-height: 1.6; margin-top: 6px; }
  .invoice-title { text-align: right; }
  .invoice-title h1 { font-size: 28px; color: #6C47FF; font-weight: 700; }
  .invoice-title p { font-size: 12px; color: #666; margin-top: 4px; }
  .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 28px; padding: 20px; background: #f9f9f7; border-radius: 8px; }
  .party h3 { font-size: 11px; font-weight: 700; color: #888; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px; }
  .party p { font-size: 12px; line-height: 1.7; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  th { padding: 10px 12px; background: #6C47FF; color: #fff; text-align: left; font-size: 11px; font-weight: 600; }
  td { padding: 10px 12px; border-bottom: 1px solid #e8e8e8; font-size: 12px; }
  tr:nth-child(even) td { background: #f9f9f7; }
  .totals { margin-left: auto; width: 320px; }
  .total-row { display: flex; justify-content: space-between; padding: 7px 0; font-size: 13px; border-bottom: 1px solid #e8e8e8; }
  .total-row.grand { font-size: 16px; font-weight: 700; color: #6C47FF; border-bottom: none; margin-top: 4px; padding-top: 10px; border-top: 2px solid #6C47FF; }
  .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e8e8e8; display: flex; justify-content: space-between; font-size: 11px; color: #888; }
  .gst-note { font-size: 11px; color: #888; margin-top: 16px; }
  .badge { display: inline-block; background: #00C9A718; color: #007A65; padding: 3px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="logo">EveKart Stores</div>
      <div class="store-info">
        ${process.env.STORE_ADDRESS ?? 'Mumbai, Maharashtra, India'}<br>
        GSTIN: ${process.env.STORE_GSTIN ?? 'GSTIN not set'}<br>
        Email: ${process.env.STORE_EMAIL ?? 'evekartstores@gmail.com'}<br>
        Phone: ${process.env.STORE_PHONE ?? '+91-9999999999'}
      </div>
    </div>
    <div class="invoice-title">
      <h1>TAX INVOICE</h1>
      <p><strong>${invoiceNum}</strong></p>
      <p>Date: ${invoiceDate}</p>
      <p>Order: #${order.orderNumber}</p>
      <br><span class="badge">PAID</span>
    </div>
  </div>

  <div class="parties">
    <div class="party">
      <h3>Bill To</h3>
      <p>
        <strong>${order.user.name ?? 'Customer'}</strong><br>
        ${order.address.line1}${order.address.line2 ? ', ' + order.address.line2 : ''}<br>
        ${order.address.city}, ${order.address.state} — ${order.address.pincode}<br>
        Phone: ${order.user.phone}<br>
        ${order.user.email ? `Email: ${order.user.email}<br>` : ''}
        ${order.buyerGstin ? `GSTIN: ${order.buyerGstin}` : ''}
      </p>
    </div>
    <div class="party">
      <h3>Ship To</h3>
      <p>
        ${order.address.name}<br>
        ${order.address.line1}${order.address.line2 ? ', ' + order.address.line2 : ''}<br>
        ${order.address.city}, ${order.address.state} — ${order.address.pincode}<br>
        Phone: ${order.address.phone}
      </p>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Product</th>
        <th>HSN</th>
        <th>Qty</th>
        <th>Rate (₹)</th>
        <th>Taxable (₹)</th>
        <th>GST %</th>
        <th>CGST (₹)</th>
        <th>SGST (₹)</th>
        <th>Total (₹)</th>
      </tr>
    </thead>
    <tbody>
      ${lineItems.map((item, i) => `
        <tr>
          <td>${i + 1}</td>
          <td>${item.title}${item.variantInfo ? `<br><span style="font-size:10px;color:#888">${JSON.stringify(item.variantInfo)}</span>` : ''}</td>
          <td>${item.product.hsnCode ?? '—'}</td>
          <td>${item.quantity}</td>
          <td>${Number(item.unitPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
          <td>${item.basePrice.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
          <td>${item.gstRate}%</td>
          <td>${item.cgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
          <td>${item.sgst.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
          <td><strong>${Number(item.totalPrice).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</strong></td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row"><span>Subtotal</span><span>₹${Number(order.subtotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
    ${Number(order.couponDiscount) > 0 ? `<div class="total-row"><span>Discount (${order.couponCode})</span><span style="color:#00C9A7">-₹${Number(order.couponDiscount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>` : ''}
    <div class="total-row"><span>Total GST (CGST + SGST)</span><span>₹${Number(order.gstAmount).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
    <div class="total-row"><span>Shipping</span><span>${Number(order.shippingCharge) === 0 ? 'FREE' : `₹${Number(order.shippingCharge).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`}</span></div>
    ${Number(order.codCharge) > 0 ? `<div class="total-row"><span>COD Charge</span><span>₹${Number(order.codCharge).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>` : ''}
    <div class="total-row grand"><span>Grand Total</span><span>₹${Number(order.grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</span></div>
  </div>

  <div class="gst-note">
    * This is a computer-generated invoice and does not require a physical signature.<br>
    * All amounts are in Indian Rupees (INR). GST paid under reverse charge: No.
  </div>

  <div class="footer">
    <div>
      <strong>Payment Method:</strong> ${order.paymentMethod}<br>
      ${order.razorpayPaymentId ? `<strong>Transaction ID:</strong> ${order.razorpayPaymentId}` : ''}
    </div>
    <div style="text-align:right">
      <strong>Thank you for shopping with EveKart Stores!</strong><br>
      For queries: ${process.env.STORE_EMAIL ?? 'evekartstores@gmail.com'}
    </div>
  </div>
</body>
</html>`

  return new NextResponse(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Disposition': `inline; filename="${invoiceNum}.html"`,
    },
  })
}
