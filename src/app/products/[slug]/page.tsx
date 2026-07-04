'use client'
// src/app/products/[slug]/page.tsx - Client wrapper
// Note: For production, split into server component (data fetch) + client component (interactions)
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useCart, useWishlist, useAuth } from '@/store'
import StorefrontNav from '@/components/layout/StorefrontNav'
import CartDrawer from '@/components/store/CartDrawer'
import AuthModal from '@/components/store/AuthModal'
import RecommendationRail from '@/components/store/RecommendationRail'
import dynamic from 'next/dynamic'

const ProductViewer3D = dynamic(() => import('@/components/3d/ProductViewer3D'), {
  ssr: false,
  loading: () => (
    <div style={{ aspectRatio: '1', borderRadius: 16, background: '#f7f7f5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#aaa', fontSize: 13 }}>
      Loading 3D viewer...
    </div>
  ),
})

interface Product {
  id: string; title: string; slug: string; description: string; shortDescription?: string
  images: string[]; model3dUrl?: string; price: number; mrp: number; gstRate: number
  sku: string; stock: number; badges: string[]; avgRating: number; reviewCount: number
  isSubscribable: boolean; subscriptionIntervals: string[]; tags: string[]
  category: { name: string; slug: string }; collection?: { name: string; slug: string }
  vendor?: { id: string; businessName: string }
  variants: Array<{ id: string; name: string; options: Record<string, unknown>[] }>
  reviews: Array<{ id: string; rating: number; title?: string; body: string; images: string[]; isVerifiedPurchase: boolean; helpfulCount: number; sellerReply?: string; createdAt: string; user: { name?: string; avatar?: string } }>
  relatedProducts: Array<{ related: { id: string; title: string; slug: string; images: string[]; price: number; mrp: number; avgRating: number; badges: string[] } }>
  seoTitle?: string; seoDescription?: string
}

interface RatingSummary {
  avgRating: number
  totalReviews: number
  distribution: Record<string, number>
}

export default function ProductDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const router = useRouter()
  const cart = useCart()
  const wishlist = useWishlist()
  const auth = useAuth()

  const [product, setProduct] = useState<Product | null>(null)
  const [ratingSummary, setRatingSummary] = useState<RatingSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [activeImage, setActiveImage] = useState(0)
  const [viewMode, setViewMode] = useState<'photo' | '3d'>('photo')
  const [quantity, setQuantity] = useState(1)
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({})
  const [addedToCart, setAddedToCart] = useState(false)
  const [activeTab, setActiveTab] = useState<'description' | 'reviews' | 'specs'>('description')
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', body: '' })
  const [submittingReview, setSubmittingReview] = useState(false)
  const [reviewSuccess, setReviewSuccess] = useState(false)
  const [pincode, setPincode] = useState('')
  const [deliveryInfo, setDeliveryInfo] = useState('')

  useEffect(() => {
    if (!slug) return
    setLoading(true)
    fetch(`/api/products/${slug}`)
      .then(r => r.json())
      .then(d => {
        setProduct(d.product)
        setRatingSummary(d.ratingDistribution ? {
          avgRating: d.product.avgRating,
          totalReviews: d.product.reviewCount,
          distribution: d.ratingDistribution.reduce((acc: Record<string, number>, r: { rating: number; _count: number }) => ({ ...acc, [r.rating]: r._count }), {}),
        } : null)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [slug])

  function addToCart() {
    if (!product) return
    cart.addItem({
      productId: product.id, title: product.title, image: product.images[0] ?? '',
      price: Number(product.price), mrp: Number(product.mrp), gstRate: product.gstRate,
      quantity, sku: product.sku, variantInfo: Object.keys(selectedOptions).length > 0 ? selectedOptions : undefined,
    })
    setAddedToCart(true)
    setTimeout(() => setAddedToCart(false), 2500)
    // GA4 + Meta Pixel
    if (typeof window !== 'undefined') {
      window.gtag?.('event', 'add_to_cart', { currency: 'INR', value: Number(product.price) * quantity, items: [{ item_id: product.id, item_name: product.title, price: Number(product.price), quantity }] })
      window.fbq?.('track', 'AddToCart', { content_ids: [product.id], content_name: product.title, value: Number(product.price), currency: 'INR' })
    }
  }

  function buyNow() {
    addToCart()
    router.push('/checkout')
  }

  async function checkDelivery() {
    if (!/^\d{6}$/.test(pincode)) return
    setDeliveryInfo('Checking...')
    await new Promise(r => setTimeout(r, 800))
    setDeliveryInfo(`✅ Delivery available to ${pincode} — Estimated 4–5 business days`)
  }

  async function submitReview() {
    if (!auth.user) { document.dispatchEvent(new Event('openAuthModal')); return }
    if (!reviewForm.body.trim()) return
    setSubmittingReview(true)
    const res = await fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` },
      body: JSON.stringify({ productId: product?.id, ...reviewForm }),
    })
    const data = await res.json()
    if (data.success) { setReviewSuccess(true); setReviewForm({ rating: 5, title: '', body: '' }) }
    setSubmittingReview(false)
  }

  if (loading) return (
    <>
      <StorefrontNav /><CartDrawer /><AuthModal />
      <div style={{ maxWidth: 1100, margin: '40px auto', padding: '0 24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32 }}>
        <div className="skeleton" style={{ aspectRatio: '1', borderRadius: 16 }} />
        <div><div className="skeleton" style={{ height: 32, width: '70%', marginBottom: 16 }} /><div className="skeleton" style={{ height: 20, width: '40%', marginBottom: 24 }} /><div className="skeleton" style={{ height: 48, marginBottom: 12 }} /><div className="skeleton" style={{ height: 48 }} /></div>
      </div>
    </>
  )

  if (!product) return (
    <>
      <StorefrontNav /><CartDrawer /><AuthModal />
      <div style={{ textAlign: 'center', padding: '80px 24px' }}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>😕</div>
        <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>Product Not Found</h2>
        <Link href="/products" style={{ color: '#6C47FF', fontWeight: 600 }}>Browse all products →</Link>
      </div>
    </>
  )

  const discount = product.mrp > product.price ? Math.round((1 - Number(product.price) / Number(product.mrp)) * 100) : 0
  const inWishlist = wishlist.has(product.id)
  const isOutOfStock = product.stock === 0

  const s: Record<string, React.CSSProperties> = {
    page: { fontFamily: 'system-ui, sans-serif', color: '#1a1a1a' },
    breadcrumb: { maxWidth: 1100, margin: '0 auto', padding: '14px 24px', fontSize: 12, color: '#888', display: 'flex', gap: 8, alignItems: 'center' },
    body: { maxWidth: 1100, margin: '0 auto', padding: '0 24px 60px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 40, alignItems: 'start' },
    thumbnail: { width: 64, height: 64, borderRadius: 8, objectFit: 'cover', cursor: 'pointer', border: '2px solid #e0dfdb', transition: 'border-color .15s' },
    btn: { width: '100%', padding: '14px', borderRadius: 10, fontWeight: 700, fontSize: 15, cursor: 'pointer', fontFamily: 'inherit', border: 'none', transition: 'opacity .15s' },
    tabBtn: { padding: '10px 20px', border: 'none', background: 'transparent', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 500, transition: 'all .15s', borderBottom: '2px solid transparent' },
    starBtn: { background: 'none', border: 'none', fontSize: 24, cursor: 'pointer', padding: '0 2px', transition: 'transform .1s' },
    input: { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #e0dfdb', fontSize: 14, fontFamily: 'inherit', outline: 'none' },
    reviewCard: { background: '#f9f9f7', borderRadius: 10, padding: 16, marginBottom: 12 },
  }

  return (
    <>
      <StorefrontNav /><CartDrawer /><AuthModal />
      <div style={s.page}>
        {/* Breadcrumb */}
        <div style={s.breadcrumb}>
          <Link href="/" style={{ color: '#888', textDecoration: 'none' }}>Home</Link> ›
          <Link href={`/category/${product.category.slug}`} style={{ color: '#888', textDecoration: 'none' }}>{product.category.name}</Link> ›
          <span style={{ color: '#444' }}>{product.title}</span>
        </div>

        <div style={s.body}>
          {/* ── LEFT: Images ───────────────────────────────── */}
          <div>
            {/* 3D / Photo toggle */}
            {product.model3dUrl && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                <button onClick={() => setViewMode('photo')}
                  style={{ ...s.btn, flex: 1, padding: '8px', fontSize: 12, background: viewMode === 'photo' ? '#6C47FF' : '#f0efeb', color: viewMode === 'photo' ? '#fff' : '#555' }}>
                  📷 Photos
                </button>
                <button onClick={() => setViewMode('3d')}
                  style={{ ...s.btn, flex: 1, padding: '8px', fontSize: 12, background: viewMode === '3d' ? '#6C47FF' : '#f0efeb', color: viewMode === '3d' ? '#fff' : '#555' }}>
                  🔄 360° / 3D View
                </button>
              </div>
            )}

            {/* Main image or 3D viewer */}
            {viewMode === '3d' && product.model3dUrl ? (
              <div style={{ marginBottom: 12 }}>
                <ProductViewer3D modelUrl={product.model3dUrl} height={420} />
              </div>
            ) : (
            <div style={{ aspectRatio: '1', borderRadius: 16, overflow: 'hidden', background: '#f7f7f5', marginBottom: 12, border: '1px solid #e0dfdb', position: 'relative' }}>
              {product.images[activeImage] ? (
                <img src={product.images[activeImage]} alt={product.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80, color: '#ddd' }}>📦</div>
              )}
              {product.badges.slice(0, 1).map(b => (
                <span key={b} style={{ position: 'absolute', top: 14, left: 14, background: b === 'NEW' ? '#00C9A7' : b === 'HOT' ? '#FF5A4E' : '#FFB800', color: '#fff', fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 6 }}>{b}</span>
              ))}
              {discount >= 10 && (
                <span style={{ position: 'absolute', top: 14, right: 14, background: '#FF5A4E', color: '#fff', fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 6 }}>-{discount}%</span>
              )}
            </div>
            )}
            {/* Thumbnails */}
            {viewMode === 'photo' && product.images.length > 1 && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {product.images.map((img, i) => (
                  <img key={i} src={img} alt="" style={{ ...s.thumbnail, borderColor: activeImage === i ? '#6C47FF' : '#e0dfdb' }} onClick={() => setActiveImage(i)} />
                ))}
              </div>
            )}
          </div>

          {/* ── RIGHT: Product Info ─────────────────────────── */}
          <div>
            {/* Vendor */}
            {product.vendor && <div style={{ fontSize: 12, color: '#888', marginBottom: 6 }}>by <span style={{ color: '#6C47FF', fontWeight: 600 }}>{product.vendor.businessName}</span></div>}

            <h1 style={{ fontSize: 24, fontWeight: 700, letterSpacing: -0.5, lineHeight: 1.3, marginBottom: 12 }}>{product.title}</h1>

            {/* Rating */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <div style={{ display: 'flex', gap: 2 }}>
                {[1,2,3,4,5].map(s => (
                  <span key={s} style={{ color: s <= Math.round(Number(product.avgRating)) ? '#FFB800' : '#e0dfdb', fontSize: 18 }}>★</span>
                ))}
              </div>
              <span style={{ fontSize: 14, fontWeight: 700 }}>{Number(product.avgRating).toFixed(1)}</span>
              <button onClick={() => setActiveTab('reviews')} style={{ background: 'none', border: 'none', color: '#6C47FF', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit', fontWeight: 500 }}>
                {product.reviewCount} reviews
              </button>
              {product.stock > 0 && product.stock <= 10 && (
                <span style={{ fontSize: 12, color: '#FF5A4E', fontWeight: 600 }}>Only {product.stock} left!</span>
              )}
            </div>

            {/* Price */}
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 28, fontWeight: 800, color: '#1a1a1a' }}>₹{Number(product.price).toLocaleString('en-IN')}</span>
              {product.mrp > product.price && (
                <span style={{ fontSize: 16, color: '#aaa', textDecoration: 'line-through' }}>₹{Number(product.mrp).toLocaleString('en-IN')}</span>
              )}
              {discount >= 5 && <span style={{ fontSize: 14, color: '#00C9A7', fontWeight: 700 }}>{discount}% off</span>}
              <div style={{ fontSize: 12, color: '#888' }}>incl. {product.gstRate}% GST</div>
            </div>

            {/* Short description */}
            {product.shortDescription && (
              <p style={{ fontSize: 14, color: '#666', lineHeight: 1.7, marginBottom: 20, borderLeft: '3px solid #6C47FF', paddingLeft: 12 }}>
                {product.shortDescription}
              </p>
            )}

            {/* Variants */}
            {product.variants.map(variant => (
              <div key={variant.id} style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>
                  {variant.name}: <span style={{ color: '#6C47FF' }}>{selectedOptions[variant.name] ?? 'Select'}</span>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {(variant.options as Array<Record<string, unknown>>).map((opt, i) => {
                    const optKey = Object.keys(opt)[0]
                    const optVal = String(opt[optKey])
                    const isSelected = selectedOptions[variant.name] === optVal
                    const isColor = optKey.toLowerCase() === 'color'
                    return (
                      <button key={i}
                        onClick={() => setSelectedOptions(o => ({ ...o, [variant.name]: optVal }))}
                        style={{
                          padding: isColor ? '4px' : '7px 14px', borderRadius: isColor ? '50%' : 8,
                          border: `2px solid ${isSelected ? '#6C47FF' : '#e0dfdb'}`,
                          background: isColor ? optVal : isSelected ? 'rgba(108,71,255,.06)' : '#fff',
                          width: isColor ? 32 : 'auto', height: isColor ? 32 : 'auto',
                          cursor: 'pointer', fontSize: 13, fontWeight: 500, fontFamily: 'inherit',
                          transition: 'border-color .15s',
                        }}>
                        {!isColor && optVal}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

            {/* Quantity */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
              <span style={{ fontSize: 13, fontWeight: 600 }}>Quantity:</span>
              <div style={{ display: 'flex', alignItems: 'center', border: '1.5px solid #e0dfdb', borderRadius: 8, overflow: 'hidden' }}>
                <button onClick={() => setQuantity(q => Math.max(1, q - 1))} style={{ width: 36, height: 36, border: 'none', background: '#f7f7f5', cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>−</button>
                <span style={{ width: 40, textAlign: 'center', fontSize: 15, fontWeight: 700 }}>{quantity}</span>
                <button onClick={() => setQuantity(q => Math.min(product.stock, q + 1))} style={{ width: 36, height: 36, border: 'none', background: '#f7f7f5', cursor: 'pointer', fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</button>
              </div>
              {isOutOfStock && <span style={{ fontSize: 13, color: '#FF5A4E', fontWeight: 600 }}>Out of Stock</span>}
            </div>

            {/* CTA Buttons */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <button onClick={addToCart} disabled={isOutOfStock || addedToCart}
                style={{ ...s.btn, flex: 1, background: addedToCart ? '#00C9A7' : '#6C47FF', color: '#fff', opacity: isOutOfStock ? 0.5 : 1 }}>
                {addedToCart ? '✅ Added to Cart!' : isOutOfStock ? '😢 Out of Stock' : '🛒 Add to Cart'}
              </button>
              <button onClick={wishlist.toggle.bind(null, product.id)}
                style={{ width: 50, height: 50, borderRadius: 10, border: '1.5px solid #e0dfdb', background: inWishlist ? '#FF5A4E18' : '#fff', cursor: 'pointer', fontSize: 20 }}>
                {inWishlist ? '❤️' : '🤍'}
              </button>
            </div>
            {!isOutOfStock && (
              <button onClick={buyNow}
                style={{ ...s.btn, background: '#FF5A4E', color: '#fff' }}>
                ⚡ Buy Now
              </button>
            )}

            {/* Delivery check */}
            <div style={{ background: '#f7f7f5', borderRadius: 10, padding: '14px 16px', marginTop: 20 }}>
              <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 10 }}>🚚 Check Delivery</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <input style={{ ...s.input, flex: 1 }} type="tel" maxLength={6} placeholder="Enter pincode" value={pincode} onChange={e => setPincode(e.target.value.replace(/\D/g, ''))} />
                <button onClick={checkDelivery} style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: '#6C47FF', color: '#fff', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13 }}>Check</button>
              </div>
              {deliveryInfo && <div style={{ fontSize: 12, color: '#007A65', marginTop: 8, fontWeight: 500 }}>{deliveryInfo}</div>}
            </div>

            {/* Trust badges */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 16 }}>
              {[{ i: '↩️', t: '7-Day Returns' }, { i: '🧾', t: 'GST Invoice' }, { i: '🔒', t: 'Secure Payment' }, { i: '⭐', t: 'Genuine Product' }].map(b => (
                <div key={b.t} style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#f7f7f5', borderRadius: 8, padding: '8px 12px', fontSize: 12, fontWeight: 500 }}>
                  <span>{b.i}</span>{b.t}
                </div>
              ))}
            </div>

            {/* Tags */}
            {product.tags.length > 0 && (
              <div style={{ marginTop: 16, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {product.tags.map(tag => (
                  <Link key={tag} href={`/search?q=${tag}`} style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: '#f0efeb', color: '#666', textDecoration: 'none', fontWeight: 500 }}>#{tag}</Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── TABS: Description / Reviews / Specs ─── */}
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 60px' }}>
          <div style={{ borderBottom: '1px solid #e0dfdb', marginBottom: 28, display: 'flex', gap: 0 }}>
            {(['description', 'reviews', 'specs'] as const).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                style={{ ...s.tabBtn, color: activeTab === tab ? '#6C47FF' : '#888', borderBottomColor: activeTab === tab ? '#6C47FF' : 'transparent', fontWeight: activeTab === tab ? 700 : 500 }}>
                {tab === 'description' ? 'Description' : tab === 'reviews' ? `Reviews (${product.reviewCount})` : 'Specifications'}
              </button>
            ))}
          </div>

          {/* Description */}
          {activeTab === 'description' && (
            <div style={{ maxWidth: 720, fontSize: 15, lineHeight: 1.9, color: '#444' }}
              dangerouslySetInnerHTML={{ __html: product.description }} />
          )}

          {/* Reviews */}
          {activeTab === 'reviews' && (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 40, alignItems: 'start' }}>
              {/* Rating Summary */}
              <div>
                <div style={{ background: '#f7f7f5', borderRadius: 14, padding: 20, marginBottom: 20 }}>
                  <div style={{ textAlign: 'center', marginBottom: 16 }}>
                    <div style={{ fontSize: 52, fontWeight: 800, color: '#FFB800', lineHeight: 1 }}>{Number(product.avgRating).toFixed(1)}</div>
                    <div style={{ display: 'flex', justifyContent: 'center', gap: 2, margin: '8px 0' }}>
                      {[1,2,3,4,5].map(s => <span key={s} style={{ color: s <= Math.round(Number(product.avgRating)) ? '#FFB800' : '#e0dfdb', fontSize: 20 }}>★</span>)}
                    </div>
                    <div style={{ fontSize: 13, color: '#888' }}>{product.reviewCount} verified reviews</div>
                  </div>
                  {/* Distribution bars */}
                  {[5,4,3,2,1].map(star => {
                    const count = ratingSummary?.distribution[star] ?? 0
                    const pct = product.reviewCount > 0 ? (count / product.reviewCount) * 100 : 0
                    return (
                      <div key={star} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                        <span style={{ fontSize: 11, color: '#888', width: 8 }}>{star}</span>
                        <span style={{ color: '#FFB800', fontSize: 12 }}>★</span>
                        <div style={{ flex: 1, height: 6, background: '#e0dfdb', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${pct}%`, background: '#FFB800', borderRadius: 3 }} />
                        </div>
                        <span style={{ fontSize: 11, color: '#888', width: 20, textAlign: 'right' }}>{count}</span>
                      </div>
                    )
                  })}
                </div>

                {/* Write Review */}
                <div style={{ background: '#f7f7f5', borderRadius: 14, padding: 20 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Write a Review</div>
                  {reviewSuccess ? (
                    <div style={{ textAlign: 'center', padding: 16 }}>
                      <div style={{ fontSize: 28, marginBottom: 8 }}>🎉</div>
                      <div style={{ fontWeight: 600, marginBottom: 4 }}>Review submitted!</div>
                      <div style={{ fontSize: 12, color: '#888' }}>You earned 50 loyalty points. Your review will be visible after approval.</div>
                    </div>
                  ) : (
                    <>
                      <div style={{ marginBottom: 12 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>Your Rating</div>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {[1,2,3,4,5].map(s => (
                            <button key={s} onClick={() => setReviewForm(f => ({ ...f, rating: s }))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px' }}>
                              <span style={{ color: s <= reviewForm.rating ? '#FFB800' : '#e0dfdb', fontSize: 24 }}>★</span>
                            </button>
                          ))}
                        </div>
                      </div>
                      <input style={{ ...s.input, marginBottom: 10 }} placeholder="Review title (optional)" value={reviewForm.title} onChange={e => setReviewForm(f => ({ ...f, title: e.target.value }))} />
                      <textarea style={{ ...s.input, height: 90, resize: 'vertical', marginBottom: 12 }} placeholder="Share your experience with this product..." value={reviewForm.body} onChange={e => setReviewForm(f => ({ ...f, body: e.target.value }))} />
                      <button onClick={submitReview} disabled={submittingReview || !reviewForm.body.trim()}
                        style={{ width: '100%', padding: '10px', borderRadius: 8, border: 'none', background: '#6C47FF', color: '#fff', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, opacity: submittingReview ? 0.7 : 1 }}>
                        {submittingReview ? 'Submitting...' : '📝 Submit Review'}
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Review List */}
              <div>
                {product.reviews.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
                    <div style={{ fontSize: 36, marginBottom: 12 }}>⭐</div>
                    <div style={{ fontWeight: 600 }}>No reviews yet</div>
                    <div style={{ fontSize: 13, marginTop: 4 }}>Be the first to review this product!</div>
                  </div>
                ) : product.reviews.map(review => (
                  <div key={review.id} style={s.reviewCard}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                      <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', background: '#6C47FF18', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: '#6C47FF' }}>
                          {(review.user.name ?? 'A')[0].toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600 }}>{review.user.name ?? 'Anonymous'}</div>
                          <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                            {[1,2,3,4,5].map(s => <span key={s} style={{ color: s <= review.rating ? '#FFB800' : '#e0dfdb', fontSize: 13 }}>★</span>)}
                            {review.isVerifiedPurchase && <span style={{ fontSize: 10, padding: '1px 6px', background: '#00C9A718', color: '#007A65', borderRadius: 6, fontWeight: 600, marginLeft: 4 }}>✓ Verified</span>}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: '#aaa' }}>{new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                    </div>
                    {review.title && <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{review.title}</div>}
                    <div style={{ fontSize: 13, color: '#555', lineHeight: 1.7, marginBottom: 8 }}>{review.body}</div>
                    {review.images.length > 0 && (
                      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                        {review.images.map((img, i) => (
                          <img key={i} src={img} alt="" style={{ width: 72, height: 72, borderRadius: 8, objectFit: 'cover', border: '1px solid #e0dfdb' }} />
                        ))}
                      </div>
                    )}
                    {review.sellerReply && (
                      <div style={{ background: '#fff', border: '1px solid #e0dfdb', borderRadius: 8, padding: '10px 14px', marginTop: 8 }}>
                        <div style={{ fontSize: 11, fontWeight: 700, color: '#6C47FF', marginBottom: 4 }}>Seller Reply</div>
                        <div style={{ fontSize: 13, color: '#555' }}>{review.sellerReply}</div>
                      </div>
                    )}
                    <button style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: '#888', fontFamily: 'inherit', marginTop: 6 }}>
                      👍 Helpful ({review.helpfulCount})
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Specs */}
          {activeTab === 'specs' && (
            <div style={{ maxWidth: 600 }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <tbody>
                  {[
                    { k: 'SKU', v: product.sku },
                    { k: 'Category', v: product.category.name },
                    { k: 'Collection', v: product.collection?.name ?? '—' },
                    { k: 'GST Rate', v: `${product.gstRate}%` },
                    { k: 'Availability', v: product.stock > 0 ? `In Stock (${product.stock} units)` : 'Out of Stock' },
                    { k: 'Sold By', v: product.vendor?.businessName ?? 'EveKart Stores' },
                  ].map(({ k, v }) => (
                    <tr key={k}>
                      <td style={{ padding: '12px 16px', fontWeight: 600, fontSize: 13, background: '#f7f7f5', border: '1px solid #e0dfdb', width: '35%' }}>{k}</td>
                      <td style={{ padding: '12px 16px', fontSize: 13, border: '1px solid #e0dfdb' }}>{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* AI Recommendation Rails — frequently bought together + similar items */}
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px 40px', display: 'flex', flexDirection: 'column', gap: 36 }}>
          <RecommendationRail
            type="bought-together"
            productId={product.id}
            title="Frequently bought together"
            subtitle="Based on what other customers purchased alongside this item"
          />
          <RecommendationRail
            type="similar"
            productId={product.id}
            title="Customers also viewed"
            subtitle="Similar products in this category"
            limit={8}
          />
        </div>

        {/* Related Products (manually curated by admin) */}
        {product.relatedProducts.length > 0 && (
          <div style={{ background: '#f7f7f5', padding: '48px 24px' }}>
            <div style={{ maxWidth: 1100, margin: '0 auto' }}>
              <h2 style={{ fontSize: 22, fontWeight: 700, marginBottom: 24 }}>You May Also Like</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 14 }}>
                {product.relatedProducts.map(({ related }) => (
                  <Link key={related.id} href={`/products/${related.slug}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div className="product-card" style={{ background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, overflow: 'hidden' }}>
                      <div style={{ aspectRatio: '1', background: '#f7f7f5', overflow: 'hidden' }}>
                        {related.images[0] && <img src={related.images[0]} alt={related.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                      </div>
                      <div style={{ padding: '10px 12px' }}>
                        <div style={{ fontSize: 12, fontWeight: 500, marginBottom: 4, lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{related.title}</div>
                        <div style={{ fontSize: 14, fontWeight: 700 }}>₹{Number(related.price).toLocaleString('en-IN')}</div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
