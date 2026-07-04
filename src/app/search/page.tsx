'use client'
// src/app/search/page.tsx
import { useState, useEffect, useCallback, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useCart, useWishlist } from '@/store'
import StorefrontNav from '@/components/layout/StorefrontNav'
import CartDrawer from '@/components/store/CartDrawer'
import AuthModal from '@/components/store/AuthModal'

interface Product {
  id: string; title: string; slug: string; images: string[]
  price: number; mrp: number; avgRating: number; reviewCount: number
  badges: string[]; stock: number; category: { name: string; slug: string }
}

function SearchContent() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const query = searchParams.get('q') ?? ''
  const cart = useCart()
  const wishlist = useWishlist()

  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [searchInput, setSearchInput] = useState(query)
  const [sort, setSort] = useState('popular')
  const [addedId, setAddedId] = useState<string | null>(null)

  const fetchResults = useCallback(async () => {
    if (!query) { setProducts([]); setLoading(false); return }
    setLoading(true)
    const res = await fetch(`/api/products?q=${encodeURIComponent(query)}&limit=24&sort=${sort}`)
    const data = await res.json()
    setProducts(data.products ?? [])
    setTotal(data.pagination?.total ?? 0)
    setLoading(false)
  }, [query, sort])

  useEffect(() => { fetchResults() }, [fetchResults])
  useEffect(() => { setSearchInput(query) }, [query])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (searchInput.trim()) router.push(`/search?q=${encodeURIComponent(searchInput.trim())}`)
  }

  function addToCart(p: Product) {
    cart.addItem({ productId: p.id, title: p.title, image: p.images[0] ?? '', price: Number(p.price), mrp: Number(p.mrp), gstRate: 18, quantity: 1, sku: p.id })
    setAddedId(p.id); setTimeout(() => setAddedId(null), 2000)
  }

  const s: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#f7f7f5', fontFamily: 'system-ui, sans-serif', color: '#1a1a1a' },
    body: { maxWidth: 1200, margin: '0 auto', padding: '32px 24px' },
    searchBar: { display: 'flex', gap: 10, marginBottom: 24, maxWidth: 600 },
    input: { flex: 1, padding: '12px 18px', borderRadius: 10, border: '1.5px solid #e0dfdb', fontSize: 15, fontFamily: 'inherit', outline: 'none' },
    btn: { padding: '12px 24px', borderRadius: 10, border: 'none', background: '#6C47FF', color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14 },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, overflow: 'hidden', position: 'relative' as const, transition: 'all .2s' },
    badge: { fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 6, color: '#fff' },
    cardBtn: { padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, fontWeight: 600 },
  }

  return (
    <>
      <StorefrontNav /><CartDrawer /><AuthModal />
      <div style={s.page}>
        <div style={s.body}>
          <form onSubmit={handleSearch} style={s.searchBar}>
            <input style={s.input} value={searchInput} onChange={e => setSearchInput(e.target.value)} placeholder="Search for products, brands and more..." autoFocus />
            <button type="submit" style={s.btn}>🔍 Search</button>
          </form>

          {query && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
              <div style={{ fontSize: 15 }}>
                {loading ? 'Searching...' : <>Showing results for <strong>"{query}"</strong> — {total} products found</>}
              </div>
              <select value={sort} onChange={e => setSort(e.target.value)}
                style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid #e0dfdb', fontSize: 13, background: '#fff', fontFamily: 'inherit', cursor: 'pointer' }}>
                <option value="popular">Most Relevant</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          )}

          {!query ? (
            <div style={{ textAlign: 'center', padding: '60px 24px' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🔍</div>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>Search for anything</div>
              <div style={{ fontSize: 14, color: '#888' }}>Try searching for "blue kurta", "wireless earbuds", or "yoga mat"</div>
            </div>
          ) : loading ? (
            <div style={s.grid}>
              {Array(8).fill(0).map((_, i) => (
                <div key={i} style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb' }}>
                  <div className="skeleton" style={{ aspectRatio: '1' }} />
                  <div style={{ padding: 14 }}><div className="skeleton" style={{ height: 14, marginBottom: 8 }} /><div className="skeleton" style={{ height: 18, width: '50%' }} /></div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 12, border: '1px solid #e0dfdb' }}>
              <div style={{ fontSize: 48, marginBottom: 14 }}>😕</div>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>No results for "{query}"</div>
              <div style={{ fontSize: 14, color: '#888', marginBottom: 20 }}>Try different keywords or browse our categories</div>
              <Link href="/" style={{ ...s.btn, textDecoration: 'none', display: 'inline-block' }}>Browse All Categories</Link>
            </div>
          ) : (
            <div style={s.grid}>
              {products.map(p => {
                const discount = p.mrp > p.price ? Math.round((1 - Number(p.price) / Number(p.mrp)) * 100) : 0
                const inWish = wishlist.has(p.id)
                const justAdded = addedId === p.id
                return (
                  <div key={p.id} style={s.card}>
                    <Link href={`/products/${p.slug}`} style={{ textDecoration: 'none' }}>
                      <div style={{ aspectRatio: '1', background: '#f7f7f5', position: 'relative', overflow: 'hidden' }}>
                        {p.images[0] ? <img src={p.images[0]} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, color: '#ddd' }}>📦</div>}
                        {p.badges.slice(0,1).map(b => <span key={b} style={{ ...s.badge, position: 'absolute', top: 8, left: 8, background: b === 'NEW' ? '#00C9A7' : '#FF5A4E' }}>{b}</span>)}
                        {discount >= 10 && <span style={{ ...s.badge, position: 'absolute', top: 8, right: 8, background: '#FF5A4E' }}>-{discount}%</span>}
                      </div>
                    </Link>
                    <button onClick={() => wishlist.toggle(p.id)} style={{ position: 'absolute', top: 40, right: 8, background: '#fff', border: '1px solid #e0dfdb', borderRadius: '50%', width: 28, height: 28, cursor: 'pointer', fontSize: 12 }}>{inWish ? '❤️' : '🤍'}</button>
                    <div style={{ padding: '12px 14px' }}>
                      <div style={{ fontSize: 11, color: '#888', marginBottom: 3 }}>{p.category?.name}</div>
                      <Link href={`/products/${p.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4, marginBottom: 6, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.title}</div>
                      </Link>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 15, fontWeight: 800 }}>₹{Number(p.price).toLocaleString('en-IN')}</span>
                        <button onClick={() => addToCart(p)} disabled={p.stock === 0} style={{ ...s.cardBtn, background: justAdded ? '#00C9A7' : '#6C47FF', color: '#fff' }}>
                          {justAdded ? '✓' : '+ Cart'}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>}>
      <SearchContent />
    </Suspense>
  )
}
