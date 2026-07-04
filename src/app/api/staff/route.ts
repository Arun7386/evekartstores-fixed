// src/app/api/staff/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

function guard(req: NextRequest): NextResponse | null {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  // Only SUPER_ADMIN and ADMIN can manage other staff members — not MANAGER etc.
  if (!['SUPER_ADMIN', 'ADMIN'].includes(user.role)) return NextResponse.json({ error: 'Forbidden — super admin access required' }, { status: 403 })
  return null
}

export async function GET(req: NextRequest) {
  const err = guard(req); if (err) return err

  const staff = await prisma.user.findMany({
    where: { role: { in: ADMIN_ROLES } },
    orderBy: { createdAt: 'desc' },
    include: { staffAccount: { select: { lastLogin: true } } },
  })

  return NextResponse.json({
    staff: staff.map(s => ({
      id: s.id, name: s.name, phone: s.phone, email: s.email, role: s.role,
      isActive: s.isActive, lastLogin: s.staffAccount?.lastLogin, createdAt: s.createdAt,
    })),
  })
}

export async function POST(req: NextRequest) {
  const err = guard(req); if (err) return err
  try {
    const data = await req.json()
    const user = await prisma.user.upsert({
      where: { phone: data.phone },
      update: { role: data.role, name: data.name, email: data.email },
      create: {
        phone: data.phone, name: data.name, email: data.email, role: data.role,
        referralCode: `STAFF${Date.now().toString(36).toUpperCase()}`,
      },
    })
    await prisma.staffAccount.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id, permissions: {} },
    })
    return NextResponse.json({ success: true, staff: user })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Failed to invite staff member' }, { status: 500 })
  }
}
