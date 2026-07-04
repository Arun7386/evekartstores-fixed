// src/app/api/products/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

// ─── GET /api/products — List with filters ──────────────────────
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)

  const page = parseInt(searchParams.get('page') ?? '1')
  const limit = parseInt(searchParams.get('limit') ?? '24')
  const skip = (page - 1) * limit

  const categorySlug = searchParams.get('category')
  const collectionSlug = searchParams.get('collection')
  const search = searchParams.get('q')
  const minPrice = searchParams.get('minPrice')
  const maxPrice = searchParams.get('maxPrice')
  const minRating = searchParams.get('minRating')
  const sort = searchParams.get('sort') ?? 'newest'
  const featured = searchParams.get('featured')
  const vendorId = searchParams.get('vendor')

  const where: Record<string, unknown> = { isActive: true }

  if (categorySlug) {
    where.category = { slug: categorySlug }
  }
  if (collectionSlug) {
    where.collection = { slug: collectionSlug }
  }
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { description: { contains: search, mode: 'insensitive' } },
      { tags: { has: search } },
      { sku: { contains: search, mode: 'insensitive' } },
    ]
  }
  if (minPrice || maxPrice) {
    where.price = {
      ...(minPrice ? { gte: parseFloat(minPrice) } : {}),
      ...(maxPrice ? { lte: parseFloat(maxPrice) } : {}),
    }
  }
  if (minRating) {
    where.avgRating = { gte: parseFloat(minRating) }
  }
  if (featured === 'true') {
    where.isFeatured = true
  }
  if (vendorId) {
    where.vendorId = vendorId
  }

  const orderByMap = {
    newest: 'createdAt_desc',
    oldest: 'createdAt_asc',
    price_asc: 'price_asc',
    price_desc: 'price_desc',
    rating: 'avgRating_desc',
    popular: 'salesCount_desc',
  } as Record<string, string>;
const orderBy = orderByMap[sort] ?? 'createdAt_desc';

  const [field, dir] = orderBy.split('_')

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { [field]: dir },
      skip,
      take: limit,
      select: {
        id: true,
        title: true,
        slug: true,
        images: true,
        price: true,
        mrp: true,
        gstRate: true,
        sku: true,
        stock: true,
        badges: true,
        avgRating: true,
        reviewCount: true,
        isFeatured: true,
        isSubscribable: true,
        category: { select: { id: true, name: true, slug: true } },
        collection: { select: { name: true, slug: true } },
        vendor: { select: { businessName: true } },
      },
    }),
    prisma.product.count({ where }),
  ])

  return NextResponse.json({
    products,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  })
}

// ─── POST /api/products — Create product (admin) ────────────────
export async function POST(req: NextRequest) {
  try {
    const user = verifyToken(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

    const data = await req.json()

    const product = await prisma.product.create({
      data: {
        title: data.title,
        slug: data.slug ?? data.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: data.description,
        shortDescription: data.shortDescription,
        images: data.images ?? [],
        model3dUrl: data.model3dUrl,
        price: data.price,
        mrp: data.mrp,
        costPrice: data.costPrice,
        gstRate: data.gstRate ?? 18,
        hsnCode: data.hsnCode,
        sku: data.sku,
        stock: data.stock ?? 0,
        lowStockThreshold: data.lowStockThreshold ?? 10,
        weight: data.weight,
        length: data.length,
        width: data.width,
        height: data.height,
        categoryId: data.categoryId,
        collectionId: data.collectionId,
        vendorId: data.vendorId,
        tags: data.tags ?? [],
        badges: data.badges ?? [],
        isActive: data.isActive ?? true,
        isFeatured: data.isFeatured ?? false,
        isSubscribable: data.isSubscribable ?? false,
        subscriptionIntervals: data.subscriptionIntervals ?? [],
        seoTitle: data.seoTitle,
        seoDescription: data.seoDescription,
        translations: data.translations,
        variants: data.variants ? {
          create: data.variants,
        } : undefined,
      },
    })

    return NextResponse.json({ success: true, product })
  } catch (err: unknown) {
    const error = err as { code?: string; message: string }
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'SKU or slug already exists' }, { status: 409 })
    }
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
  }
}
