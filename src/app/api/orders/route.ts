// src/app/api/orders/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

// ─── GET /api/orders — Admin order list with filters ─────────────
// Note: customers accessing THEIR OWN orders use GET /api/auth/orders
// (filtered to their userId via JWT). This route returns ALL orders
// and is admin-only — it contains full customer PII.
export async function GET(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })
  const { searchParams } = new URL(req.url)
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '20')
  const skip = (page - 1) * limit
  const status = searchParams.get('status')
  const payment = searchParams.get('payment')
  const search = searchParams.get('q')
  const userId = searchParams.get('userId')
  const from = searchParams.get('from')
  const to = searchParams.get('to')

  const where: Record<string, unknown> = {}
  if (status) where.fulfillmentStatus = status
  if (payment) where.paymentStatus = payment
  if (userId) where.userId = userId
  if (from || to) {
    where.createdAt = {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(to) } : {}),
    }
  }
  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: 'insensitive' } },
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { phone: { contains: search } } },
      { awbCode: { contains: search } },
    ]
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        user: { select: { name: true, phone: true, email: true } },
        address: true,
        items: {
          include: { product: { select: { title: true, images: true } } },
        },
      },
    }),
    prisma.order.count({ where }),
  ])

  return NextResponse.json({ orders, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } })
}
