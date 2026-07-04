// src/app/api/vendors/[id]/payout/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const { id } = await params
  const vendor = await prisma.vendor.findUnique({ where: { id } })
  if (!vendor) return NextResponse.json({ error: 'Vendor not found' }, { status: 404 })

  const amount = Number(vendor.pendingPayout)
  if (amount <= 0) return NextResponse.json({ error: 'No pending payout' }, { status: 400 })

  const tdsAmount = Math.round(amount * 0.01 * 100) / 100
  const netAmount = amount - tdsAmount

  const payout = await prisma.vendorPayout.create({
    data: { vendorId: id, amount, tdsAmount, netAmount, status: 'PROCESSING' },
  })

  await prisma.vendor.update({ where: { id }, data: { pendingPayout: 0 } })
  return NextResponse.json({ success: true, payout })
}
