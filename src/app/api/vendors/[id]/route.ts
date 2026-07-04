// src/app/api/vendors/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

function guard(req: NextRequest): NextResponse | null {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })
  return null
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const err = guard(req); if (err) return err
  const { id } = await params
  const vendor = await prisma.vendor.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, phone: true, email: true } },
      products: { select: { id: true, title: true, price: true, stock: true, isActive: true } },
      payouts: { orderBy: { createdAt: 'desc' }, take: 10 },
    },
  })
  if (!vendor) return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })
  return NextResponse.json({ vendor })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const err = guard(req); if (err) return err
  const { id } = await params
  const data = await req.json()

  const vendor = await prisma.vendor.update({
    where: { id },
    data: {
      ...(data.status !== undefined && { status: data.status }),
      ...(data.commissionPct !== undefined && { commissionPct: data.commissionPct }),
      ...(data.businessName !== undefined && { businessName: data.businessName }),
    },
  })
  return NextResponse.json({ success: true, vendor })
}
