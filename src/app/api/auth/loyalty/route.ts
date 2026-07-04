// src/app/api/auth/loyalty/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/utils/auth'

export async function GET(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const [history, currentUser] = await Promise.all([
    prisma.loyaltyHistory.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
    prisma.user.findUnique({ where: { id: user.userId }, select: { loyaltyPoints: true } }),
  ])

  return NextResponse.json({ history, balance: currentUser?.loyaltyPoints ?? 0 })
}
