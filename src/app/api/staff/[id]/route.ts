// src/app/api/staff/[id]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/utils/auth'

function guard(req: NextRequest): NextResponse | null {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['SUPER_ADMIN', 'ADMIN'].includes(user.role)) return NextResponse.json({ error: 'Forbidden — super admin access required' }, { status: 403 })
  return null
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const err = guard(req); if (err) return err
  const { id } = await params
  const data = await req.json()

  const user = await prisma.user.update({
    where: { id },
    data: {
      ...(data.isActive !== undefined && { isActive: data.isActive }),
      ...(data.role !== undefined && { role: data.role }),
    },
  })
  return NextResponse.json({ success: true, staff: user })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const err = guard(req); if (err) return err
  const { id } = await params
  // Demote to customer rather than hard-delete (preserves order/activity history)
  await prisma.user.update({ where: { id }, data: { role: 'CUSTOMER', isActive: false } })
  return NextResponse.json({ success: true })
}
