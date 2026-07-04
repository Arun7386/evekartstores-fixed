// src/app/api/vendors/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

// GET — list all vendors (admin only — contains business and bank PII)
export async function GET(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const vendors = await prisma.vendor.findMany({
    orderBy: { createdAt: 'desc' },
    include: { user: { select: { name: true, phone: true, email: true } } },
  })
  return NextResponse.json({ vendors })
}

// POST — vendor self-signup (any authenticated user can apply)
export async function POST(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Login required to apply as a vendor' }, { status: 401 })

  try {
    const data = await req.json()
    const vendor = await prisma.vendor.create({
      data: {
        userId: user.userId, // always use the verified token userId, never client-supplied
        businessName: data.businessName,
        gstNumber: data.gstNumber,
        panNumber: data.panNumber,
        bankAccountName: data.bankAccountName,
        bankAccount: data.bankAccount,
        bankIfsc: data.bankIfsc,
        commissionPct: data.commissionPct ?? 10,
        status: 'PENDING',
      },
    })
    return NextResponse.json({ success: true, vendor })
  } catch (err: unknown) {
    const error = err as { code?: string }
    if (error.code === 'P2002') return NextResponse.json({ error: 'Vendor account already exists for this user' }, { status: 409 })
    return NextResponse.json({ error: 'Failed to create vendor application' }, { status: 500 })
  }
}
