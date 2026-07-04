// src/app/api/recommendations/route.ts
import { NextRequest, NextResponse } from 'next/server'
import {
  getFrequentlyBoughtTogether,
  getSimilarProducts,
  getPersonalizedRecommendations,
  getTrendingProducts,
  getCartRecommendations,
} from '@/lib/ai/recommendations'
import { verifyToken } from '@/lib/utils/auth'

// GET /api/recommendations?type=similar&productId=xxx&limit=8
// GET /api/recommendations?type=bought-together&productId=xxx
// GET /api/recommendations?type=personalized          (uses auth token if present)
// GET /api/recommendations?type=trending
// GET /api/recommendations?type=cart&productIds=a,b,c
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const type = searchParams.get('type') ?? 'trending'
  const productId = searchParams.get('productId')
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '8'), 24) // hard cap to prevent abuse

  try {
    switch (type) {
      case 'bought-together': {
        if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })
        const items = await getFrequentlyBoughtTogether(productId, limit)
        return NextResponse.json({ items, strategy: 'bought-together' })
      }

      case 'similar': {
        if (!productId) return NextResponse.json({ error: 'productId required' }, { status: 400 })
        const items = await getSimilarProducts(productId, limit)
        return NextResponse.json({ items, strategy: 'similar' })
      }

      case 'personalized': {
        const user = verifyToken(req) // optional — null is fine, falls back to trending
        const items = await getPersonalizedRecommendations(user?.userId ?? null, limit)
        return NextResponse.json({ items, strategy: 'personalized' })
      }

      case 'cart': {
        const productIds = (searchParams.get('productIds') ?? '').split(',').filter(Boolean)
        const items = await getCartRecommendations(productIds, limit)
        return NextResponse.json({ items, strategy: 'cart' })
      }

      case 'trending':
      default: {
        const items = await getTrendingProducts(limit)
        return NextResponse.json({ items, strategy: 'trending' })
      }
    }
  } catch (err) {
    console.error('Recommendations error:', err)
    // Recommendations should never break the page they're embedded in —
    // return an empty list rather than a 500 the frontend has to handle specially.
    return NextResponse.json({ items: [], strategy: type, error: 'Failed to generate recommendations' })
  }
}
