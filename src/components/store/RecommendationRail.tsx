'use client'
// src/components/store/RecommendationRail.tsx
//
// Reusable horizontal product rail powered by /api/recommendations.
// Used for: "Frequently bought together" (PDP), "Customers also viewed" (PDP),
// "Recommended for you" (homepage), "Complete your order" (cart drawer).
//
// Renders nothing if the API returns zero items — recommendation sections
// should never show an empty/awkward UI state.

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useCart } from '@/store'

interface RecommendedProduct {
  id: string; title: string; slug: string; images: string[]
  price: number; mrp: number; avgRating: number; reviewCount: number
  badges: string[]; reason: string
}

interface Props {
  type: 'bought-together' | 'similar' | 'personalized' | 'trending' | 'cart'
  productId?: string
  cartProductIds?: string[]
  title: string
  subtitle?: string
  limit?: number
  showAddToCart?: boolean
}

export default function RecommendationRail({ type, productId, cartProductIds, title, subtitle, limit = 8, showAddToCart = true }: Props) {
  const [items, setItems] = useState<RecommendedProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [addedId, setAddedId] = useState<string | null>(null)
  const cart = useCart()

  useEffect(() => {
    const params = new URLSearchParams({ type, limit: String(limit) })
    if (productId) params.set('productId', productId)
    if (cartProductIds?.length) params.set('productIds', cartProductIds.join(','))

    setLoading(true)
    fetch(`/api/recommendations?${params}`)
      .then(r => r.json())
      .then(d => setItems(d.items ?? []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false))
  }, [type, productId, cartProductIds?.join(','), limit])

  function addToCart(p: RecommendedProduct) {
    cart.addItem({ productId: p.id, title: p.title, image: p.images[0] ?? '', price: p.price, mrp: p.mrp, gstRate: 18, quantity: 1, sku: p.id })
    setAddedId(p.id)
    setTimeout(() => setAddedId(null), 2000)
  }

  // Don't render section at all if empty (after loading) — no awkward "no recommendations" UI
  if (!loading && items.length === 0) return null

  const s: Record<string, React.CSSProperties> = {
    section: { marginBottom: 8 },
    header: { marginBottom: 16 },
    h2: { fontSize: 18, fontWeight: 700, letterSpacing: -0.3 },
    sub: { fontSize: 12, color: '#888', marginTop: 3 },
    scroller: { display: 'flex', gap: 12, overflowX: 'auto', paddingBottom: 8, scrollSnapType: 'x mandatory' },
    card: { flex: '0 0 160px', scrollSnapAlign: 'start', background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, overflow: 'hidden' },
    skeletonCard: { flex: '0 0 160px', background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, overflow: 'hidden' },
    cartBtn: { width: '100%', padding: '6px', borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, fontWeight: 600, marginTop: 6 },
  }

  return (
    <div style={s.section}>
      <div style={s.header}>
        <div style={s.h2}>{title}</div>
        {subtitle && <div style={s.sub}>{subtitle}</div>}
      </div>
      <div style={s.scroller}>
        {loading ? (
          Array(4).fill(0).map((_, i) => (
            <div key={i} style={s.skeletonCard}>
              <div className="skeleton" style={{ aspectRatio: '1' }} />
              <div style={{ padding: 10 }}>
                <div className="skeleton" style={{ height: 12, marginBottom: 6 }} />
                <div className="skeleton" style={{ height: 14, width: '60%' }} />
              </div>
            </div>
          ))
        ) : items.map(p => {
          const discount = p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0
          const justAdded = addedId === p.id
          return (
            <div key={p.id} style={s.card}>
              <Link href={`/products/${p.slug}`} style={{ textDecoration: 'none' }}>
                <div style={{ aspectRatio: '1', background: '#f7f7f5', position: 'relative', overflow: 'hidden' }}>
                  {p.images[0]
                    ? <img src={p.images[0]} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 28, color: '#ddd' }}>📦</div>}
                  {discount >= 10 && (
                    <span style={{ position: 'absolute', top: 6, right: 6, background: '#FF5A4E', color: '#fff', fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 5 }}>-{discount}%</span>
                  )}
                </div>
              </Link>
              <div style={{ padding: '10px 10px 12px' }}>
                <Link href={`/products/${p.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                  <div style={{ fontSize: 11, fontWeight: 500, lineHeight: 1.35, marginBottom: 5, height: 30, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                    {p.title}
                  </div>
                </Link>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                  <span style={{ fontSize: 13, fontWeight: 700 }}>₹{p.price.toLocaleString('en-IN')}</span>
                  {p.mrp > p.price && <span style={{ fontSize: 10, color: '#aaa', textDecoration: 'line-through' }}>₹{p.mrp.toLocaleString('en-IN')}</span>}
                </div>
                {showAddToCart && (
                  <button onClick={() => addToCart(p)}
                    style={{ ...s.cartBtn, background: justAdded ? '#00C9A7' : '#6C47FF18', color: justAdded ? '#fff' : '#6C47FF' }}>
                    {justAdded ? '✓ Added' : '+ Add to Cart'}
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
