// src/app/api/coupons/validate/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/utils/auth'

export async function POST(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 })

  const { code, cartTotal, productIds, categoryIds } = await req.json()
  if (!code) return NextResponse.json({ error: 'Coupon code required' }, { status: 400 })

  const coupon = await prisma.coupon.findFirst({
    where: { code: code.toUpperCase(), isActive: true },
    include: { usages: { where: { userId: user.userId } } },
  })

  if (!coupon) return NextResponse.json({ valid: false, error: 'Invalid coupon code' })

  // Expiry check
  const now = new Date()
  if (coupon.validFrom > now) return NextResponse.json({ valid: false, error: 'Coupon not yet active' })
  if (coupon.validTill && coupon.validTill < now) return NextResponse.json({ valid: false, error: 'Coupon has expired' })

  // Usage limit check
  if (coupon.maxUses && coupon.totalUses >= coupon.maxUses)
    return NextResponse.json({ valid: false, error: 'Coupon usage limit reached' })

  // Per-user limit
  if (coupon.usages.length >= coupon.perUserLimit)
    return NextResponse.json({ valid: false, error: `You've already used this coupon ${coupon.perUserLimit} time(s)` })

  // Min cart value
  if (coupon.minCartValue && cartTotal < Number(coupon.minCartValue))
    return NextResponse.json({ valid: false, error: `Minimum order of ₹${coupon.minCartValue} required` })

  // Category/product restriction
  if (coupon.categoryIds.length > 0 && !categoryIds?.some((id: string) => coupon.categoryIds.includes(id)))
    return NextResponse.json({ valid: false, error: 'Coupon not applicable for selected items' })

  if (coupon.productIds.length > 0 && !productIds?.some((id: string) => coupon.productIds.includes(id)))
    return NextResponse.json({ valid: false, error: 'Coupon not applicable for selected products' })

  // Calculate discount
  let discount = 0
  let freeShipping = false

  switch (coupon.type) {
    case 'FLAT':
      discount = Math.min(Number(coupon.value), cartTotal)
      break
    case 'PERCENT':
      discount = (cartTotal * Number(coupon.value)) / 100
      if (coupon.maxDiscount) discount = Math.min(discount, Number(coupon.maxDiscount))
      break
    case 'FREE_SHIPPING':
      freeShipping = true
      discount = 0
      break
    case 'BOGO':
      discount = 0 // handled at item level
      break
  }

  discount = Math.round(discount * 100) / 100

  return NextResponse.json({
    valid: true,
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: Number(coupon.value),
      description: coupon.description,
    },
    discount,
    freeShipping,
    message: freeShipping ? 'Free shipping applied!' : `You save ₹${discount.toLocaleString('en-IN')}!`,
  })
}
