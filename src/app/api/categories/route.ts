// src/app/api/categories/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

// GET /api/categories — list all (for nav, admin dropdowns)
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const includeInactive = searchParams.get('all') === 'true'

  const categories = await prisma.category.findMany({
    where: includeInactive ? {} : { isActive: true },
    orderBy: { sortOrder: 'asc' },
    include: {
      collections: {
        where: includeInactive ? {} : { isActive: true },
        orderBy: { sortOrder: 'asc' },
        select: { id: true, name: true, slug: true, image: true },
      },
      _count: { select: { products: true } },
    },
  })

  return NextResponse.json({ categories })
}

// POST /api/categories — create category (admin)
export async function POST(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  try {
    const data = await req.json()
    const category = await prisma.category.create({
      data: {
        name: data.name,
        slug: data.slug ?? data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        description: data.description,
        image: data.image,
        bannerImage: data.bannerImage,
        icon: data.icon,
        seoTitle: data.seoTitle,
        seoDesc: data.seoDesc,
        sortOrder: data.sortOrder ?? 0,
        isActive: data.isActive ?? true,
      },
    })
    return NextResponse.json({ success: true, category })
  } catch (err: unknown) {
    const error = err as { code?: string }
    if (error.code === 'P2002') return NextResponse.json({ error: 'Slug already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}
