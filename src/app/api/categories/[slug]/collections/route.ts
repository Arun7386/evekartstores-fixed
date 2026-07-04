// src/app/api/categories/[slug]/collections/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

// POST — Add a collection to a category
export async function POST(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const { slug } = await params
  const data = await req.json()

  const category = await prisma.category.findFirst({ where: { OR: [{ slug }, { id: slug }] } })
  if (!category) return NextResponse.json({ error: 'Category not found' }, { status: 404 })

  try {
    const collection = await prisma.collection.create({
      data: {
        categoryId: category.id,
        name: data.name,
        slug: data.slug ?? `${category.slug}-${data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        description: data.description,
        image: data.image,
        bannerImage: data.bannerImage,
        seoTitle: data.seoTitle,
        seoDesc: data.seoDesc,
        sortOrder: data.sortOrder ?? 0,
        isActive: data.isActive ?? true,
      },
    })
    return NextResponse.json({ success: true, collection })
  } catch (err: unknown) {
    const error = err as { code?: string }
    if (error.code === 'P2002') return NextResponse.json({ error: 'Collection slug already exists' }, { status: 409 })
    return NextResponse.json({ error: 'Failed to create collection' }, { status: 500 })
  }
}

// GET — List collections for a category
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const category = await prisma.category.findFirst({ where: { OR: [{ slug }, { id: slug }] } })
  if (!category) return NextResponse.json({ error: 'Category not found' }, { status: 404 })

  const collections = await prisma.collection.findMany({
    where: { categoryId: category.id },
    orderBy: { sortOrder: 'asc' },
    include: { _count: { select: { products: true } } },
  })
  return NextResponse.json({ collections })
}
