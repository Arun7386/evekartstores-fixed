// src/app/api/categories/[slug]/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const category = await prisma.category.findFirst({
    where: { OR: [{ slug }, { id: slug }] },
    include: {
      collections: { where: { isActive: true }, orderBy: { sortOrder: 'asc' } },
      _count: { select: { products: true } },
    },
  })
  if (!category) return NextResponse.json({ error: 'Category not found' }, { status: 404 })
  return NextResponse.json({ category })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const { slug } = await params
  const data = await req.json()
  try {
    const category = await prisma.category.update({
      where: { id: slug },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.slug !== undefined && { slug: data.slug }),
        ...(data.description !== undefined && { description: data.description }),
        ...(data.image !== undefined && { image: data.image }),
        ...(data.bannerImage !== undefined && { bannerImage: data.bannerImage }),
        ...(data.icon !== undefined && { icon: data.icon }),
        ...(data.seoTitle !== undefined && { seoTitle: data.seoTitle }),
        ...(data.seoDesc !== undefined && { seoDesc: data.seoDesc }),
        ...(data.sortOrder !== undefined && { sortOrder: data.sortOrder }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    })
    return NextResponse.json({ success: true, category })
  } catch {
    return NextResponse.json({ error: 'Update failed' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  const { slug } = await params
  const productCount = await prisma.product.count({ where: { categoryId: slug } })
  if (productCount > 0) {
    return NextResponse.json({ error: `Cannot delete: ${productCount} products still assigned to this category` }, { status: 400 })
  }
  await prisma.category.delete({ where: { id: slug } })
  return NextResponse.json({ success: true })
}
