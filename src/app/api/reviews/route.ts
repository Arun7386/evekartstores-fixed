// src/app/api/reviews/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/utils/auth'

// GET /api/reviews?productId=xxx
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const productId = searchParams.get('productId')
  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '10')
  const rating = searchParams.get('rating')

  if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })

  const where: Record<string, unknown> = { productId, isApproved: true }
  if (rating) where.rating = parseInt(rating)

  const [reviews, total, stats] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: [{ isFeatured: 'desc' }, { helpfulCount: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      include: { user: { select: { name: true, avatar: true } } },
    }),
    prisma.review.count({ where }),
    prisma.review.aggregate({
      where: { productId, isApproved: true },
      _avg: { rating: true },
      _count: true,
    }),
  ])

  // Rating distribution
  const dist = await prisma.review.groupBy({
    by: ['rating'],
    where: { productId, isApproved: true },
    _count: true,
  })

  return NextResponse.json({
    reviews,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    summary: {
      avgRating: stats._avg.rating ?? 0,
      totalReviews: stats._count,
      distribution: dist.reduce((acc, d) => ({ ...acc, [d.rating]: d._count }), {} as Record<number, number>),
    },
  })
}

// POST /api/reviews — submit review
export async function POST(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Login required' }, { status: 401 })

  const { productId, orderItemId, rating, title, body, images, videos } = await req.json()
  if (!productId || !rating || !body) {
    return NextResponse.json({ error: 'productId, rating and body are required' }, { status: 400 })
  }

  // Check duplicate
  const existing = await prisma.review.findFirst({ where: { productId, userId: user.userId } })
  if (existing) return NextResponse.json({ error: 'You already reviewed this product' }, { status: 409 })

  // Check if verified purchase
  const isVerified = !!(orderItemId && await prisma.orderItem.findFirst({
    where: { id: orderItemId, order: { userId: user.userId, paymentStatus: 'PAID' } },
  }))

  const review = await prisma.review.create({
    data: {
      productId, userId: user.userId, orderItemId: orderItemId ?? null,
      rating, title: title ?? null, body,
      images: images ?? [], videos: videos ?? [],
      isVerifiedPurchase: isVerified,
      isApproved: false, // admin must approve
    },
  })

  // Award loyalty points
  await prisma.user.update({
    where: { id: user.userId },
    data: { loyaltyPoints: { increment: 50 } },
  })
  await prisma.loyaltyHistory.create({
    data: { userId: user.userId, points: 50, reason: 'Review submitted', orderId: null },
  })

  return NextResponse.json({ success: true, review, pointsEarned: 50 })
}

// PATCH /api/reviews — admin approve/feature/reply
export async function PATCH(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { reviewId, action, data } = await req.json()

  switch (action) {
    case 'approve':
      const approved = await prisma.review.update({
        where: { id: reviewId },
        data: { isApproved: true },
      })
      // Update product avg rating
      const stats = await prisma.review.aggregate({
        where: { productId: approved.productId, isApproved: true },
        _avg: { rating: true }, _count: true,
      })
      await prisma.product.update({
        where: { id: approved.productId },
        data: { avgRating: stats._avg.rating ?? 0, reviewCount: stats._count },
      })
      return NextResponse.json({ success: true })

    case 'reject':
      await prisma.review.delete({ where: { id: reviewId } })
      return NextResponse.json({ success: true })

    case 'feature':
      await prisma.review.update({ where: { id: reviewId }, data: { isFeatured: data.isFeatured } })
      return NextResponse.json({ success: true })

    case 'reply':
      await prisma.review.update({
        where: { id: reviewId },
        data: { sellerReply: data.reply, sellerRepliedAt: new Date() },
      })
      return NextResponse.json({ success: true })

    case 'helpful':
      await prisma.review.update({
        where: { id: reviewId },
        data: { helpfulCount: { increment: 1 } },
      })
      return NextResponse.json({ success: true })

    default:
      return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  }
}
