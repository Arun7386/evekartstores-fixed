// src/lib/ai/recommendations.ts
//
// EveKart Stores — Recommendation Engine
//
// Deliberately NOT LLM-based: recommendations run on hot paths (homepage,
// product page, cart drawer) where latency and cost compound across every
// pageview. Instead this combines three classic, fast, explainable strategies
// that compute directly from Postgres data:
//
//   1. "Frequently bought together"  — co-purchase counting from OrderItems
//   2. "Customers also viewed"       — content-based similarity (category,
//                                       tags, price band)
//   3. "Recommended for you"         — collaborative filtering from a user's
//                                       own purchase/view history
//
// Each strategy degrades gracefully: a brand-new product with zero order
// history falls back to content-based similarity; a brand-new user with no
// history falls back to trending/bestsellers. Nothing here ever throws for
// "not enough data" — it returns an empty array and the caller decides
// whether to hide the section.

import { prisma } from '@/lib/db/prisma'

export interface RecommendedProduct {
  id: string
  title: string
  slug: string
  images: string[]
  price: number
  mrp: number
  avgRating: number
  reviewCount: number
  badges: string[]
  reason: string // human-readable explanation, shown in UI as a small label
}

const SELECT_FIELDS = {
  id: true, title: true, slug: true, images: true,
  price: true, mrp: true, avgRating: true, reviewCount: true, badges: true,
} as const

// ─────────────────────────────────────────────────────────────────
// STRATEGY 1 — Frequently Bought Together
// Counts how often other products appear in the SAME order as the
// given product, across all paid orders. Classic market-basket analysis,
// no ML required — just a GROUP BY co-occurrence count.
// ─────────────────────────────────────────────────────────────────
export async function getFrequentlyBoughtTogether(productId: string, limit = 4): Promise<RecommendedProduct[]> {
  // Find order IDs that contain this product
  const ordersWithProduct = await prisma.orderItem.findMany({
    where: { productId, order: { paymentStatus: 'PAID' } },
    select: { orderId: true },
    distinct: ['orderId'],
    take: 500, // cap for performance on high-volume products
  })
  const orderIds = ordersWithProduct.map(o => o.orderId)
  if (orderIds.length === 0) return await contentBasedFallback(productId, limit, 'Frequently bought together')

  // Count co-occurring products in those same orders
  const coOccurring = await prisma.orderItem.groupBy({
    by: ['productId'],
    where: { orderId: { in: orderIds }, productId: { not: productId } },
    _count: { productId: true },
    orderBy: { _count: { productId: 'desc' } },
    take: limit,
  })

  if (coOccurring.length === 0) return await contentBasedFallback(productId, limit, 'Frequently bought together')

  const products = await prisma.product.findMany({
    where: { id: { in: coOccurring.map(c => c.productId) }, isActive: true },
    select: SELECT_FIELDS,
  })

  // Preserve co-occurrence ranking (Prisma `findMany` doesn't guarantee order-by-IN-list order)
  const byId = new Map(products.map(p => [p.id, p]))
  return coOccurring
    .map(c => byId.get(c.productId))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .map(p => toRecommended(p, 'Frequently bought together'))
}

// ─────────────────────────────────────────────────────────────────
// STRATEGY 2 — Content-Based Similarity ("Customers also viewed")
// Scores other active products by shared category, overlapping tags,
// and price-band closeness. No purchase history needed, so this also
// serves as the fallback for new products with zero sales.
// ─────────────────────────────────────────────────────────────────
export async function getSimilarProducts(productId: string, limit = 8): Promise<RecommendedProduct[]> {
  const source = await prisma.product.findUnique({
    where: { id: productId },
    select: { id: true, categoryId: true, collectionId: true, tags: true, price: true },
  })
  if (!source) return []

  const priceMin = Number(source.price) * 0.5
  const priceMax = Number(source.price) * 1.8

  const candidates = await prisma.product.findMany({
    where: {
      id: { not: productId },
      isActive: true,
      OR: [
        { categoryId: source.categoryId },
        { tags: { hasSome: source.tags } },
      ],
    },
    select: { ...SELECT_FIELDS, categoryId: true, collectionId: true, tags: true, price: true, salesCount: true },
    take: 60, // pull a wider candidate pool, then score + trim client-side
  })

  const scored = candidates.map(p => {
    let score = 0
    if (p.categoryId === source.categoryId) score += 3
    if (p.collectionId && p.collectionId === source.collectionId) score += 2
    const sharedTags = p.tags.filter(t => source.tags.includes(t)).length
    score += sharedTags * 1.5
    const priceNum = Number(p.price)
    if (priceNum >= priceMin && priceNum <= priceMax) score += 1
    score += Math.min(p.salesCount / 50, 2) // mild popularity boost, capped
    return { product: p, score }
  })

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(s => toRecommended(s.product, 'Customers also viewed'))
}

async function contentBasedFallback(productId: string, limit: number, reason: string): Promise<RecommendedProduct[]> {
  const similar = await getSimilarProducts(productId, limit)
  return similar.map(p => ({ ...p, reason }))
}

// ─────────────────────────────────────────────────────────────────
// STRATEGY 3 — Personalized "Recommended for you"
// Collaborative-filtering-lite: looks at the user's own purchased +
// viewed categories, weights toward categories they engage with most,
// and surfaces popular products from those categories they haven't
// already bought. Falls back to global bestsellers for new users.
// ─────────────────────────────────────────────────────────────────
export async function getPersonalizedRecommendations(userId: string | null, limit = 12): Promise<RecommendedProduct[]> {
  if (!userId) return await getTrendingProducts(limit)

  const purchasedItems = await prisma.orderItem.findMany({
    where: { order: { userId, paymentStatus: 'PAID' } },
    select: { productId: true, product: { select: { categoryId: true } } },
    take: 200,
  })

  if (purchasedItems.length === 0) return await getTrendingProducts(limit)

  const purchasedProductIds = new Set(purchasedItems.map(i => i.productId))

  // Weight categories by purchase frequency
  const categoryWeights = new Map<string, number>()
  for (const item of purchasedItems) {
    const catId = item.product.categoryId
    categoryWeights.set(catId, (categoryWeights.get(catId) ?? 0) + 1)
  }
  const topCategories = [...categoryWeights.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([catId]) => catId)

  const candidates = await prisma.product.findMany({
    where: {
      categoryId: { in: topCategories },
      id: { notIn: [...purchasedProductIds] },
      isActive: true,
      stock: { gt: 0 },
    },
    select: SELECT_FIELDS,
    orderBy: [{ salesCount: 'desc' }, { avgRating: 'desc' }],
    take: limit,
  })

  if (candidates.length < limit) {
    // Top up with trending products if the user's categories don't have enough stock
    const trending = await getTrendingProducts(limit - candidates.length, [...purchasedProductIds, ...candidates.map(c => c.id)])
    return [
      ...candidates.map(p => toRecommended(p, 'Based on your purchases')),
      ...trending,
    ]
  }

  return candidates.map(p => toRecommended(p, 'Based on your purchases'))
}

// ─────────────────────────────────────────────────────────────────
// STRATEGY 4 — Trending / Bestsellers (cold-start fallback)
// Used for: new users, logged-out homepage, empty-cart suggestions.
// ─────────────────────────────────────────────────────────────────
export async function getTrendingProducts(limit = 12, excludeIds: string[] = []): Promise<RecommendedProduct[]> {
  const products = await prisma.product.findMany({
    where: {
      isActive: true,
      stock: { gt: 0 },
      ...(excludeIds.length > 0 && { id: { notIn: excludeIds } }),
    },
    select: SELECT_FIELDS,
    orderBy: [{ salesCount: 'desc' }, { viewCount: 'desc' }],
    take: limit,
  })
  return products.map(p => toRecommended(p, 'Trending now'))
}

// ─────────────────────────────────────────────────────────────────
// STRATEGY 5 — Cart-aware cross-sell ("Complete the look")
// Given the current cart's product IDs, suggests complementary items
// from the same categories that aren't already in the cart.
// ─────────────────────────────────────────────────────────────────
export async function getCartRecommendations(cartProductIds: string[], limit = 4): Promise<RecommendedProduct[]> {
  if (cartProductIds.length === 0) return await getTrendingProducts(limit)

  // Pull "frequently bought together" for each cart item, merge, dedupe
  const results = await Promise.all(
    cartProductIds.slice(0, 3).map(id => getFrequentlyBoughtTogether(id, 3))
  )

  const merged = new Map<string, RecommendedProduct>()
  for (const list of results) {
    for (const p of list) {
      if (!cartProductIds.includes(p.id) && !merged.has(p.id)) {
        merged.set(p.id, { ...p, reason: 'Goes well with your cart' })
      }
    }
  }

  const combined = [...merged.values()]
  if (combined.length >= limit) return combined.slice(0, limit)

  // Top up with trending if not enough co-purchase data yet
  const trending = await getTrendingProducts(limit - combined.length, [...cartProductIds, ...combined.map(c => c.id)])
  return [...combined, ...trending]
}

// ─────────────────────────────────────────────────────────────────
function toRecommended(
  p: { id: string; title: string; slug: string; images: string[]; price: unknown; mrp: unknown; avgRating: unknown; reviewCount: number; badges: string[] },
  reason: string
): RecommendedProduct {
  return {
    id: p.id, title: p.title, slug: p.slug, images: p.images,
    price: Number(p.price), mrp: Number(p.mrp), avgRating: Number(p.avgRating),
    reviewCount: p.reviewCount, badges: p.badges, reason,
  }
}
