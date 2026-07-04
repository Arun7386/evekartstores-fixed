// src/app/api/payment/create-order/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { createRazorpayOrder } from '@/lib/integrations/razorpay'
import { calculateGST } from '@/lib/integrations/razorpay'
import { verifyToken } from '@/lib/utils/auth'
import { format } from 'date-fns'
import { v4 as uuid } from 'uuid'

export async function POST(req: NextRequest) {
  try {
    const authedUser = verifyToken(req)
    if (!authedUser) return NextResponse.json({ error: 'Login required to place an order' }, { status: 401 })

    const body = await req.json()
    const { addressId, items, couponCode, paymentMethod, buyerGstin, isGiftOrder, giftMessage } = body
    // userId is taken from the verified JWT, never trusted from the request body —
    // otherwise any caller could place orders (and spend loyalty points, apply
    // single-use coupons, etc.) as an arbitrary other user.
    const userId = authedUser.userId

    if (!addressId || !items?.length) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    // Confirm the address actually belongs to this user — otherwise a caller
    // could ship orders to themselves while billing under someone else's
    // saved address, or probe for valid address IDs belonging to other users.
    const address = await prisma.address.findFirst({ where: { id: addressId, userId } })
    if (!address) return NextResponse.json({ error: 'Address not found' }, { status: 404 })

    // ─── Validate & Lock Stock ────────────────────────────────────
    const productIds = items.map((i: { productId: string }) => i.productId)
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    })

    let subtotal = 0
    let totalGst = 0
    const orderItemsData = []

    for (const item of items) {
      const product = products.find(p => p.id === item.productId)
      if (!product) return NextResponse.json({ error: `Product ${item.productId} not found` }, { status: 404 })
      if (product.stock < item.quantity) return NextResponse.json({ error: `Insufficient stock for ${product.title}` }, { status: 400 })

      const unitPrice = Number(product.price)
      const gst = calculateGST(unitPrice * item.quantity, product.gstRate)
      subtotal += unitPrice * item.quantity
      totalGst += gst.gstAmount

      orderItemsData.push({
        productId: product.id,
        title: product.title,
        image: product.images[0] ?? '',
        sku: product.sku,
        variantInfo: item.variantInfo ?? null,
        quantity: item.quantity,
        unitPrice,
        gstRate: product.gstRate,
        gstAmount: gst.gstAmount,
        totalPrice: unitPrice * item.quantity,
        vendorId: product.vendorId,
      })
    }

    // ─── Apply Coupon ─────────────────────────────────────────────
    let discount = 0
    if (couponCode) {
      const coupon = await prisma.coupon.findFirst({
        where: {
          code: couponCode,
          isActive: true,
          validFrom: { lte: new Date() },
          OR: [{ validTill: null }, { validTill: { gte: new Date() } }],
        },
      })
      if (coupon) {
        if (!coupon.minCartValue || subtotal >= Number(coupon.minCartValue)) {
          if (coupon.type === 'FLAT') {
            discount = Number(coupon.value)
          } else if (coupon.type === 'PERCENT') {
            discount = (subtotal * Number(coupon.value)) / 100
            if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount))
          } else if (coupon.type === 'FREE_SHIPPING') {
            discount = 0 // handled in shipping
          }
        }
      }
    }

    const shippingCharge = subtotal - discount >= 499 ? 0 : 49
    const codCharge = paymentMethod === 'COD' ? 20 : 0
    const grandTotal = subtotal - discount + totalGst + shippingCharge + codCharge

    // ─── Generate Order Number ────────────────────────────────────
    const count = await prisma.order.count()
    const orderNumber = `EK-${format(new Date(), 'yyyy')}-${String(count + 1).padStart(5, '0')}`
    const orderId = uuid()

    // ─── Create Razorpay Order (if not COD) ───────────────────────
    let razorpayOrderId: string | null = null
    if (paymentMethod !== 'COD') {
      const rpOrder = await createRazorpayOrder({
        amount: grandTotal,
        receipt: orderNumber,
        notes: { order_id: orderId, customer_id: userId },
      })
      razorpayOrderId = rpOrder.id
    }

    // ─── Save Order to DB ─────────────────────────────────────────
    const order = await prisma.order.create({
      data: {
        id: orderId,
        orderNumber,
        userId,
        addressId,
        subtotal,
        couponCode: couponCode ?? null,
        couponDiscount: discount,
        gstAmount: totalGst,
        shippingCharge,
        codCharge,
        grandTotal,
        paymentMethod,
        paymentStatus: paymentMethod === 'COD' ? 'PENDING' : 'PENDING',
        razorpayOrderId,
        buyerGstin: buyerGstin ?? null,
        isGiftOrder: isGiftOrder ?? false,
        giftMessage: giftMessage ?? null,
        items: { create: orderItemsData },
        statusHistory: {
          create: { status: 'Order Placed', note: 'Order created successfully' },
        },
      },
      include: { items: true, address: true, user: true },
    })

    // ─── Decrement Stock ──────────────────────────────────────────
    for (const item of orderItemsData) {
      await prisma.product.update({
        where: { id: item.productId },
        data: { stock: { decrement: item.quantity }, salesCount: { increment: item.quantity } },
      })
    }

    // ─── Clear Cart ───────────────────────────────────────────────
    await prisma.cartItem.deleteMany({ where: { userId } })

    return NextResponse.json({
      success: true,
      order: {
        id: order.id,
        orderNumber: order.orderNumber,
        grandTotal: order.grandTotal,
        razorpayOrderId,
        paymentMethod,
      },
    })
  } catch (err) {
    console.error('Create order error:', err)
    return NextResponse.json({ error: 'Failed to create order' }, { status: 500 })
  }
}
