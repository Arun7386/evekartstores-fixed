'use client'
// src/app/category/[slug]/page.tsx
import { useState, useEffect, useCallback } from 'react'
import { useParams, useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useCart, useWishlist } from '@/store'
import StorefrontNav from '@/components/layout/StorefrontNav'
import CartDrawer from '@/components/store/CartDrawer'
import AuthModal from '@/components/store/AuthModal'

interface Product {
  id: string; title: string; slug: string; images: string[]
  price: number; mrp: number; avgRating: number; reviewCount: number
  badges: string[]; stock: number; category: { name: string; slug: string }
  collection?: { name: string; slug: string }
}

interface Category {
  id: string; name: string; slug: string; icon?: string
  description?: string; bannerImage?: string
  collections: Array<{ id: string; name: string; slug: string }>
}

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'popular', label: 'Most Popular' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
]

export default function CategoryPage() {
  const { slug } = useParams<{ slug: string }>()
  const searchParams = useSearchParams()
  const router = useRouter()
  const cart = useCart()
  const wishlist = useWishlist()

  const [category, setCategory] = useState<Category | null>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [sort, setSort] = useState('newest')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [minRating, setMinRating] = useState('')
  const [activeCollection, setActiveCollection] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [addedId, setAddedId] = useState<string | null>(null)

  const LIMIT = 20

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({
      category: slug, page: String(page), limit: String(LIMIT), sort,
      ...(minPrice && { minPrice }), ...(maxPrice && { maxPrice }),
      ...(minRating && { minRating }),
      ...(activeCollection && { collection: activeCollection }),
    })
    const res = await fetch(`/api/products?${params}`)
    const data = await res.json()
    setProducts(data.products ?? [])
    setTotal(data.pagination?.total ?? 0)
    setLoading(false)
  }, [slug, page, sort, minPrice, maxPrice, minRating, activeCollection])

  useEffect(() => {
    // Fetch category info
    fetch(`/api/categories/${slug}`)
      .then(r => r.json())
      .then(d => setCategory(d.category))
      .catch(() => {})
  }, [slug])

  useEffect(() => { fetchProducts() }, [fetchProducts])

  function addToCart(p: Product) {
    cart.addItem({ productId: p.id, title: p.title, image: p.images[0] ?? '', price: Number(p.price), mrp: Number(p.mrp), gstRate: 18, quantity: 1, sku: p.id })
    setAddedId(p.id)
    setTimeout(() => setAddedId(null), 2000)
  }

  function resetFilters() {
    setMinPrice(''); setMaxPrice(''); setMinRating(''); setActiveCollection(''); setSort('newest'); setPage(1)
  }

  const discount = (p: Product) => p.mrp > p.price ? Math.round((1 - Number(p.price) / Number(p.mrp)) * 100) : 0

  const s: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#f7f7f5', fontFamily: 'system-ui, sans-serif', color: '#1a1a1a' },
    banner: { background: 'linear-gradient(135deg, #6C47FF, #2E86DE)', padding: '48px 24px', textAlign: 'center', color: '#fff' },
    body: { maxWidth: 1200, margin: '0 auto', padding: '28px 24px', display: 'grid', gridTemplateColumns: '240px 1fr', gap: 24, alignItems: 'start' },
    sidebar: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, padding: 20, position: 'sticky' as const, top: 24 },
    sideSection: { marginBottom: 24, paddingBottom: 20, borderBottom: '1px solid #f0efeb' },
    sideSectionTitle: { fontSize: 12, fontWeight: 700, color: '#888', textTransform: 'uppercase' as const, letterSpacing: 0.5, marginBottom: 12 },
    collBtn: { display: 'block', width: '100%', textAlign: 'left' as const, padding: '8px 10px', borderRadius: 7, border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, transition: 'all .15s', marginBottom: 2 },
    priceInput: { width: '100%', padding: '8px 10px', borderRadius: 7, border: '1.5px solid #e0dfdb', fontSize: 13, fontFamily: 'inherit', outline: 'none' },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, overflow: 'hidden', transition: 'all .2s', cursor: 'pointer' },
    badge: { fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 6, color: '#fff' },
    btn: { padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600 },
    topBar: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18, flexWrap: 'wrap' as const, gap: 10 },
  }

  return (
    <>
      <StorefrontNav /><CartDrawer /><AuthModal />
      <div style={s.page}>

        {/* Banner */}
        <div style={s.banner}>
          <div style={{ fontSize: 42, marginBottom: 10 }}>{category?.icon ?? '🛍️'}</div>
          <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: -1, marginBottom: 8 }}>{category?.name ?? slug}</h1>
          {category?.description && <p style={{ fontSize: 15, opacity: 0.85, maxWidth: 500, margin: '0 auto' }}>{category.description}</p>}
          {/* Breadcrumb */}
          <div style={{ fontSize: 12, opacity: 0.7, marginTop: 14, display: 'flex', justifyContent: 'center', gap: 8 }}>
            <Link href="/" style={{ color: 'rgba(255,255,255,.7)', textDecoration: 'none' }}>Home</Link>
            <span>›</span>
            <span>{category?.name ?? slug}</span>
          </div>
        </div>

        <div style={s.body}>
          {/* Sidebar Filters */}
          <div style={s.sidebar}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
              <span style={{ fontSize: 14, fontWeight: 700 }}>Filters</span>
              <button onClick={resetFilters} style={{ background: 'none', border: 'none', color: '#6C47FF', cursor: 'pointer', fontSize: 12, fontWeight: 600, fontFamily: 'inherit' }}>Reset</button>
            </div>

            {/* Collections */}
            {category?.collections && category.collections.length > 0 && (
              <div style={s.sideSection}>
                <div style={s.sideSectionTitle}>Collections</div>
                <button onClick={() => setActiveCollection('')}
                  style={{ ...s.collBtn, background: !activeCollection ? 'rgba(108,71,255,.08)' : 'transparent', color: !activeCollection ? '#6C47FF' : '#555', fontWeight: !activeCollection ? 700 : 400 }}>
                  All Collections
                </button>
                {category.collections.map(c => (
                  <button key={c.id} onClick={() => setActiveCollection(c.slug)}
                    style={{ ...s.collBtn, background: activeCollection === c.slug ? 'rgba(108,71,255,.08)' : 'transparent', color: activeCollection === c.slug ? '#6C47FF' : '#555', fontWeight: activeCollection === c.slug ? 700 : 400 }}>
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            {/* Price Range */}
            <div style={s.sideSection}>
              <div style={s.sideSectionTitle}>Price Range (₹)</div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input style={s.priceInput} type="number" placeholder="Min" value={minPrice} onChange={e => { setMinPrice(e.target.value); setPage(1) }} />
                <span style={{ color: '#aaa' }}>—</span>
                <input style={s.priceInput} type="number" placeholder="Max" value={maxPrice} onChange={e => { setMaxPrice(e.target.value); setPage(1) }} />
              </div>
              {/* Quick price pills */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                {[['0','500'], ['500','1000'], ['1000','2000'], ['2000','5000']].map(([mn, mx]) => (
                  <button key={mn} onClick={() => { setMinPrice(mn); setMaxPrice(mx); setPage(1) }}
                    style={{ fontSize: 10, padding: '3px 8px', borderRadius: 10, border: '1px solid #e0dfdb', background: minPrice === mn && maxPrice === mx ? '#6C47FF' : '#fff', color: minPrice === mn && maxPrice === mx ? '#fff' : '#555', cursor: 'pointer', fontFamily: 'inherit' }}>
                    ₹{mn}–₹{mx}
                  </button>
                ))}
              </div>
            </div>

            {/* Rating */}
            <div style={s.sideSection}>
              <div style={s.sideSectionTitle}>Minimum Rating</div>
              {[4, 3, 2].map(r => (
                <button key={r} onClick={() => { setMinRating(String(r)); setPage(1) }}
                  style={{ ...s.collBtn, background: minRating === String(r) ? 'rgba(255,184,0,.1)' : 'transparent', color: minRating === String(r) ? '#8A6A00' : '#555', fontWeight: minRating === String(r) ? 700 : 400 }}>
                  {'★'.repeat(r)}{'☆'.repeat(5 - r)} & Up
                </button>
              ))}
            </div>

            {/* Available only */}
            <div>
              <div style={s.sideSectionTitle}>Availability</div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" />
                In Stock Only
              </label>
            </div>
          </div>

          {/* Product Grid */}
          <div>
            {/* Top bar */}
            <div style={s.topBar}>
              <div style={{ fontSize: 14, color: '#888' }}>
                {loading ? 'Loading...' : <><strong style={{ color: '#1a1a1a' }}>{total.toLocaleString('en-IN')}</strong> products found</>}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 13, color: '#888' }}>Sort by:</span>
                <select
                  value={sort} onChange={e => { setSort(e.target.value); setPage(1) }}
                  style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid #e0dfdb', fontSize: 13, fontFamily: 'inherit', background: '#fff', cursor: 'pointer' }}>
                  {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
            </div>

            {/* Collection pills */}
            {category?.collections && category.collections.length > 0 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
                <button onClick={() => setActiveCollection('')}
                  style={{ ...s.btn, background: !activeCollection ? '#6C47FF' : '#fff', color: !activeCollection ? '#fff' : '#555', border: '1px solid #e0dfdb', padding: '7px 16px' }}>
                  All
                </button>
                {category.collections.map(c => (
                  <button key={c.id} onClick={() => setActiveCollection(c.slug)}
                    style={{ ...s.btn, background: activeCollection === c.slug ? '#6C47FF' : '#fff', color: activeCollection === c.slug ? '#fff' : '#555', border: '1px solid #e0dfdb', padding: '7px 16px' }}>
                    {c.name}
                  </button>
                ))}
              </div>
            )}

            {loading ? (
              <div style={s.grid}>
                {Array(8).fill(0).map((_, i) => (
                  <div key={i} style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb' }}>
                    <div className="skeleton" style={{ aspectRatio: '1' }} />
                    <div style={{ padding: 14 }}>
                      <div className="skeleton" style={{ height: 14, width: '80%', marginBottom: 8 }} />
                      <div className="skeleton" style={{ height: 18, width: '50%' }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : products.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 12, border: '1px solid #e0dfdb' }}>
                <div style={{ fontSize: 48, marginBottom: 14 }}>🔍</div>
                <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>No products found</div>
                <div style={{ fontSize: 14, color: '#888', marginBottom: 20 }}>Try adjusting your filters</div>
                <button onClick={resetFilters} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '10px 22px', fontSize: 13 }}>Clear Filters</button>
              </div>
            ) : (
              <>
                <div style={s.grid}>
                  {products.map(p => {
                    const disc = discount(p)
                    const inWish = wishlist.has(p.id)
                    const justAdded = addedId === p.id
                    return (
                      <div key={p.id} style={s.card}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.transform = 'translateY(-3px)'; (e.currentTarget as HTMLElement).style.boxShadow = '0 8px 32px rgba(0,0,0,.1)' }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.transform = 'none'; (e.currentTarget as HTMLElement).style.boxShadow = 'none' }}>
                        {/* Image */}
                        <Link href={`/products/${p.slug}`} style={{ textDecoration: 'none', display: 'block', position: 'relative' }}>
                          <div style={{ aspectRatio: '1', background: '#f7f7f5', overflow: 'hidden', position: 'relative' }}>
                            {p.images[0]
                              ? <img src={p.images[0]} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform .3s' }} onMouseEnter={e => (e.currentTarget as HTMLImageElement).style.transform = 'scale(1.05)'} onMouseLeave={e => (e.currentTarget as HTMLImageElement).style.transform = 'none'} />
                              : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, color: '#ddd' }}>📦</div>}
                            {p.badges.slice(0, 1).map(b => (
                              <span key={b} style={{ ...s.badge, position: 'absolute', top: 10, left: 10, background: b === 'NEW' ? '#00C9A7' : b === 'HOT' ? '#FF5A4E' : '#FFB800' }}>{b}</span>
                            ))}
                            {disc >= 10 && <span style={{ ...s.badge, position: 'absolute', top: 10, right: 10, background: '#FF5A4E' }}>-{disc}%</span>}
                          </div>
                        </Link>
                        {/* Wishlist */}
                        <button onClick={() => wishlist.toggle(p.id)}
                          style={{ position: 'absolute', top: 42, right: 10, background: '#fff', border: '1px solid #e0dfdb', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,.08)' }}>
                          {inWish ? '❤️' : '🤍'}
                        </button>
                        {/* Info */}
                        <div style={{ padding: '12px 14px 14px' }}>
                          <Link href={`/products/${p.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                            <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4, marginBottom: 6, color: '#1a1a1a', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                              {p.title}
                            </div>
                          </Link>
                          {Number(p.avgRating) > 0 && (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 8 }}>
                              <span style={{ color: '#FFB800', fontSize: 12 }}>{'★'.repeat(Math.round(Number(p.avgRating)))}</span>
                              <span style={{ fontSize: 11, color: '#aaa' }}>({p.reviewCount})</span>
                            </div>
                          )}
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <div>
                              <span style={{ fontSize: 16, fontWeight: 800 }}>₹{Number(p.price).toLocaleString('en-IN')}</span>
                              {p.mrp > p.price && <span style={{ fontSize: 11, color: '#aaa', textDecoration: 'line-through', marginLeft: 6 }}>₹{Number(p.mrp).toLocaleString('en-IN')}</span>}
                            </div>
                            <button onClick={() => addToCart(p)} disabled={p.stock === 0}
                              style={{ ...s.btn, background: justAdded ? '#00C9A7' : p.stock === 0 ? '#f0efeb' : '#6C47FF', color: justAdded || p.stock === 0 ? (p.stock === 0 ? '#aaa' : '#fff') : '#fff', padding: '7px 12px', fontSize: 11, opacity: p.stock === 0 ? 0.7 : 1 }}>
                              {justAdded ? '✓ Added' : p.stock === 0 ? 'Out' : '+ Cart'}
                            </button>
                          </div>
                          {p.stock > 0 && p.stock <= 5 && <div style={{ fontSize: 10, color: '#FF5A4E', marginTop: 4, fontWeight: 600 }}>Only {p.stock} left!</div>}
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Pagination */}
                {total > LIMIT && (
                  <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 32 }}>
                    {page > 1 && (
                      <button onClick={() => { setPage(p => p - 1); window.scrollTo(0, 0) }}
                        style={{ ...s.btn, background: '#fff', border: '1px solid #ddd', padding: '9px 18px', fontSize: 13 }}>← Prev</button>
                    )}
                    {Array.from({ length: Math.min(Math.ceil(total / LIMIT), 7) }, (_, i) => i + 1).map(p => (
                      <button key={p} onClick={() => { setPage(p); window.scrollTo(0, 0) }}
                        style={{ ...s.btn, background: page === p ? '#6C47FF' : '#fff', color: page === p ? '#fff' : '#444', border: '1px solid #ddd', padding: '9px 14px' }}>
                        {p}
                      </button>
                    ))}
                    {page < Math.ceil(total / LIMIT) && (
                      <button onClick={() => { setPage(p => p + 1); window.scrollTo(0, 0) }}
                        style={{ ...s.btn, background: '#fff', border: '1px solid #ddd', padding: '9px 18px', fontSize: 13 }}>Next →</button>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
