// src/app/api/coupons/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

// GET — list all coupons (admin only — includes inactive/expired coupons
// and isn't the route customers use to validate a code at checkout; see
// /api/coupons/validate for the public-facing equivalent)
export async function GET(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } })
  return NextResponse.json({ coupons })
}

// POST — create coupon (admin)
export async function POST(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  try {
    const data = await req.json()
    const coupon = await prisma.coupon.create({
      data: {
        code: data.code.toUpperCase(),
        type: data.type,
        value: data.value,
        minCartValue: data.minCartValue || null,
        maxDiscount: data.maxDiscount || null,
        maxUses: data.maxUses || null,
        perUserLimit: data.perUserLimit ?? 1,
        categoryIds: data.categoryIds ?? [],
        productIds: data.productIds ?? [],
        vendorIds: data.vendorIds ?? [],
        validFrom: data.validFrom ? new Date(data.validFrom) : new Date(),
        validTill: data.validTill ? new Date(data.validTill) : null,
        description: data.description || null,
        isActive: data.isActive ?? true,
      },
    })
    return NextResponse.json({ success: true, coupon })
  } catch (err: unknown) {
    const error = err as { code?: string }
    if (error.code === 'P2002') return NextResponse.json({ error: 'Coupon code already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed to create coupon' }, { status: 500 })
  }
}
