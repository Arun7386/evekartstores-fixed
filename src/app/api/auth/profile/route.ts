// src/app/api/auth/profile/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/utils/auth'
import { sendWelcomeEmail } from '@/lib/integrations/email'

export async function GET(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const profile = await prisma.user.findUnique({
    where: { id: user.userId },
    select: {
      id: true, name: true, phone: true, email: true, avatar: true, role: true,
      loyaltyPoints: true, referralCode: true, language: true, createdAt: true,
    },
  })
  if (!profile) return NextResponse.json({ error: 'User not found' }, { status: 404 })
  return NextResponse.json({ profile })
}

export async function PATCH(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const data = await req.json()
  const existing = await prisma.user.findUnique({ where: { id: user.userId } })

  const updated = await prisma.user.update({
    where: { id: user.userId },
    data: {
      ...(data.name !== undefined && { name: data.name }),
      ...(data.email !== undefined && { email: data.email || null }),
      ...(data.language !== undefined && { language: data.language }),
      ...(data.gstNumber !== undefined && { gstNumber: data.gstNumber }),
    },
  })

  // Send welcome email on first name set
  if (data.name && !existing?.name && updated.email) {
    sendWelcomeEmail({
      to: updated.email,
      customerName: data.name,
      referralCode: updated.referralCode,
    }).catch(console.error)
  }

  return NextResponse.json({
    success: true,
    user: {
      id: updated.id, name: updated.name, phone: updated.phone, email: updated.email,
      role: updated.role, loyaltyPoints: updated.loyaltyPoints, referralCode: updated.referralCode,
    },
  })
}
