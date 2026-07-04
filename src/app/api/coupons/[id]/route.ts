// src/app/api/coupons/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

function guard(req: NextRequest): NextResponse | null {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })
  return null
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const err = guard(req); if (err) return err
  const { id } = await params
  const data = await req.json()

  try {
    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        ...(data.code !== undefined && { code: data.code.toUpperCase() }),
        ...(data.type !== undefined && { type: data.type }),
        ...(data.value !== undefined && { value: data.value }),
        ...(data.minCartValue !== undefined && { minCartValue: data.minCartValue || null }),
        ...(data.maxDiscount !== undefined && { maxDiscount: data.maxDiscount || null }),
        ...(data.maxUses !== undefined && { maxUses: data.maxUses || null }),
        ...(data.perUserLimit !== undefined && { perUserLimit: data.perUserLimit }),
        ...(data.validTill !== undefined && { validTill: data.validTill ? new Date(data.validTill) : null }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    })
    return NextResponse.json({ success: true, coupon })
  } catch {
    return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const err = guard(req); if (err) return err
  const { id } = await params
  await prisma.coupon.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
