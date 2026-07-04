// src/app/api/products/[slug]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

// ─── GET — Single product by slug ───────────────────────────────
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params

  const product = await prisma.product.findFirst({
    where: { OR: [{ slug }, { id: slug }], isActive: true },
    include: {
      category: { select: { name: true, slug: true } },
      collection: { select: { name: true, slug: true } },
      vendor: { select: { id: true, businessName: true, avgRating: true } },
      variants: true,
      reviews: {
        where: { isApproved: true },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
        take: 20,
        include: { user: { select: { name: true, avatar: true } } },
      },
      relatedProducts: {
        include: {
          related: {
            select: {
              id: true, title: true, slug: true, images: true,
              price: true, mrp: true, avgRating: true, badges: true,
            },
          },
        },
        take: 8,
      },
    },
  })

  if (!product) return NextResponse.json({ error: 'Product not found' }, { status: 404 })

  // Track view
  prisma.product.update({
    where: { id: product.id },
    data: { viewCount: { increment: 1 } },
  }).catch(() => {})

  // Rating distribution
  const ratingDist = await prisma.review.groupBy({
    by: ['rating'],
    where: { productId: product.id, isApproved: true },
    _count: true,
  })

  return NextResponse.json({ product, ratingDistribution: ratingDist })
}

// ─── PATCH — Update product (admin) ────────────────────────────
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const { slug } = await params
  const data = await req.json()

  try {
    const product = await prisma.product.update({
      where: { id: slug },
      data: {
        ...(data.title !== undefined && { title: data.title }),
        ...(data.slug !== undefined && { slug: data.slug }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.shortDescription !== undefined && { shortDescription: data.shortDescription }),
        ...(data.images !== undefined && { images: data.images }),
        ...(data.model3dUrl !== undefined && { model3dUrl: data.model3dUrl }),
        ...(data.price !== undefined && { price: data.price }),
        ...(data.mrp !== undefined && { mrp: data.mrp }),
        ...(data.costPrice !== undefined && { costPrice: data.costPrice }),
        ...(data.gstRate !== undefined && { gstRate: data.gstRate }),
        ...(data.hsnCode !== undefined && { hsnCode: data.hsnCode }),
        ...(data.stock !== undefined && { stock: data.stock }),
        ...(data.lowStockThreshold !== undefined && { lowStockThreshold: data.lowStockThreshold }),
        ...(data.weight !== undefined && { weight: data.weight }),
        ...(data.categoryId !== undefined && { categoryId: data.categoryId }),
        ...(data.collectionId !== undefined && { collectionId: data.collectionId }),
        ...(data.vendorId !== undefined && { vendorId: data.vendorId }),
        ...(data.tags !== undefined && { tags: data.tags }),
        ...(data.badges !== undefined && { badges: data.badges }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.isFeatured !== undefined && { isFeatured: data.isFeatured }),
        ...(data.isSubscribable !== undefined && { isSubscribable: data.isSubscribable }),
        ...(data.seoTitle !== undefined && { seoTitle: data.seoTitle }),
        ...(data.seoDescription !== undefined && { seoDescription: data.seoDescription }),
        ...(data.translations !== undefined && { translations: data.translations }),
      },
    })
    return NextResponse.json({ success: true, product })
  } catch (err) {
    console.error(err)
    return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  }
}

// ─── DELETE — Remove product (admin) ───────────────────────────
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const { slug } = await params
  // Soft delete — keep for order history
  await prisma.product.update({
    where: { id: slug },
    data: { isActive: false },
  })
  return NextResponse.json({ success: true })
}
