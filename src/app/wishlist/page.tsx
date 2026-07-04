'use client'
// src/app/wishlist/page.tsx
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useWishlist, useCart } from '@/store'
import StorefrontNav from '@/components/layout/StorefrontNav'
import CartDrawer from '@/components/store/CartDrawer'
import AuthModal from '@/components/store/AuthModal'

interface Product {
  id: string; title: string; slug: string; images: string[]
  price: number; mrp: number; avgRating: number; reviewCount: number
  stock: number; badges: string[]
}

export default function WishlistPage() {
  const wishlist = useWishlist()
  const cart = useCart()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [addedId, setAddedId] = useState<string | null>(null)

  useEffect(() => {
    if (wishlist.ids.length === 0) { setProducts([]); setLoading(false); return }
    setLoading(true)
    Promise.all(wishlist.ids.map(id => fetch(`/api/products/${id}`).then(r => r.json()).catch(() => null)))
      .then(results => setProducts(results.filter(r => r?.product).map(r => r.product)))
      .finally(() => setLoading(false))
  }, [wishlist.ids])

  function addToCart(p: Product) {
    cart.addItem({ productId: p.id, title: p.title, image: p.images[0] ?? '', price: Number(p.price), mrp: Number(p.mrp), gstRate: 18, quantity: 1, sku: p.id })
    setAddedId(p.id); setTimeout(() => setAddedId(null), 2000)
  }

  function moveAllToCart() {
    products.forEach(p => { if (p.stock > 0) addToCart(p) })
  }

  const s: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#f7f7f5', fontFamily: 'system-ui, sans-serif', color: '#1a1a1a' },
    body: { maxWidth: 1100, margin: '0 auto', padding: '32px 24px' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, flexWrap: 'wrap', gap: 12 },
    grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, overflow: 'hidden', position: 'relative' as const },
    btn: { padding: '9px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 },
    cardBtn: { padding: '7px 12px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 11, fontWeight: 600 },
  }

  return (
    <>
      <StorefrontNav /><CartDrawer /><AuthModal />
      <div style={s.page}>
        <div style={s.body}>
          <div style={s.header}>
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5 }}>My Wishlist</h1>
              <div style={{ fontSize: 13, color: '#888', marginTop: 4 }}>{products.length} item{products.length !== 1 ? 's' : ''} saved</div>
            </div>
            {products.length > 0 && (
              <button onClick={moveAllToCart} style={{ ...s.btn, background: '#6C47FF', color: '#fff' }}>
                🛒 Move All to Cart
              </button>
            )}
          </div>

          {loading ? (
            <div style={s.grid}>
              {Array(4).fill(0).map((_, i) => (
                <div key={i} style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb' }}>
                  <div className="skeleton" style={{ aspectRatio: '1' }} />
                  <div style={{ padding: 14 }}><div className="skeleton" style={{ height: 14, marginBottom: 8 }} /><div className="skeleton" style={{ height: 18, width: '50%' }} /></div>
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 12, border: '1px solid #e0dfdb' }}>
              <div style={{ fontSize: 48, marginBottom: 14 }}>🤍</div>
              <div style={{ fontWeight: 700, fontSize: 18, marginBottom: 8 }}>Your wishlist is empty</div>
              <div style={{ fontSize: 14, color: '#888', marginBottom: 20 }}>Tap the heart icon on any product to save it here</div>
              <Link href="/" style={{ ...s.btn, background: '#6C47FF', color: '#fff', textDecoration: 'none', display: 'inline-block' }}>
                Explore Products
              </Link>
            </div>
          ) : (
            <div style={s.grid}>
              {products.map(p => {
                const discount = p.mrp > p.price ? Math.round((1 - Number(p.price) / Number(p.mrp)) * 100) : 0
                const justAdded = addedId === p.id
                return (
                  <div key={p.id} style={s.card}>
                    <Link href={`/products/${p.slug}`} style={{ textDecoration: 'none' }}>
                      <div style={{ aspectRatio: '1', background: '#f7f7f5', position: 'relative', overflow: 'hidden' }}>
                        {p.images[0] ? <img src={p.images[0]} alt={p.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, color: '#ddd' }}>📦</div>}
                        {discount >= 10 && <span style={{ position: 'absolute', top: 8, right: 8, background: '#FF5A4E', color: '#fff', fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 6 }}>-{discount}%</span>}
                      </div>
                    </Link>
                    <button onClick={() => wishlist.toggle(p.id)} style={{ position: 'absolute', top: 8, left: 8, background: '#fff', border: '1px solid #e0dfdb', borderRadius: '50%', width: 30, height: 30, cursor: 'pointer', fontSize: 14 }}>❤️</button>
                    <div style={{ padding: '12px 14px' }}>
                      <Link href={`/products/${p.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                        <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4, marginBottom: 6, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{p.title}</div>
                      </Link>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: 15, fontWeight: 800 }}>₹{Number(p.price).toLocaleString('en-IN')}</span>
                        <button onClick={() => addToCart(p)} disabled={p.stock === 0}
                          style={{ ...s.cardBtn, background: justAdded ? '#00C9A7' : p.stock === 0 ? '#f0efeb' : '#6C47FF', color: p.stock === 0 ? '#aaa' : '#fff' }}>
                          {justAdded ? '✓ Added' : p.stock === 0 ? 'Out of Stock' : '+ Cart'}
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
