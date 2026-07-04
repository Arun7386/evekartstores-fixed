// src/app/page.tsx
import Link from 'next/link'
import { prisma } from '@/lib/db/prisma'
import StorefrontNav from '@/components/layout/StorefrontNav'
import CartDrawer from '@/components/store/CartDrawer'
import AuthModal from '@/components/store/AuthModal'
import RecommendationRail from '@/components/store/RecommendationRail'
import CategoryCard from '@/components/store/CategoryCard'

const CATEGORIES = [
  { icon: '👗', name: 'Fashion', slug: 'fashion', color: '#6C47FF' },
  { icon: '📱', name: 'Mobile Accessories', slug: 'mobile-accessories', color: '#2E86DE' },
  { icon: '💻', name: 'Electronics', slug: 'electronics', color: '#00C9A7' },
  { icon: '⌚', name: 'Smart Gadgets', slug: 'smart-gadgets', color: '#FFB800' },
  { icon: '🛋️', name: 'Home & Furniture', slug: 'home-furniture', color: '#FF5A4E' },
  { icon: '🍳', name: 'Kitchen', slug: 'kitchen', color: '#6C47FF' },
  { icon: '💄', name: 'Beauty & Care', slug: 'beauty-personal-care', color: '#FF5A4E' },
  { icon: '🧸', name: 'Toys & Baby', slug: 'toys-baby-care', color: '#FFB800' },
  { icon: '🏋️', name: 'Sports & Fitness', slug: 'sports-fitness', color: '#00C9A7' },
  { icon: '🐾', name: 'Pet Store', slug: 'pet-store', color: '#2E86DE' },
  { icon: '🏍️', name: 'Bike Accessories', slug: 'bike-accessories', color: '#6C47FF' },
  { icon: '📚', name: 'Books', slug: 'books', color: '#FFB800' },
  { icon: '👟', name: 'Footwear', slug: 'footwear', color: '#FF5A4E' },
  { icon: '🎁', name: 'Gifting', slug: 'gifting', color: '#00C9A7' },
  { icon: '✈️', name: 'Travel', slug: 'travel', color: '#2E86DE' },
]

async function getFeaturedProducts() {
  try {
    return await prisma.product.findMany({
      where: { isActive: true, isFeatured: true },
      take: 8,
      orderBy: { salesCount: 'desc' },
      select: {
        id: true, title: true, slug: true, images: true,
        price: true, mrp: true, avgRating: true, reviewCount: true, badges: true,
        category: { select: { name: true } },
      },
    })
  } catch { return [] }
}

async function getNewArrivals() {
  try {
    return await prisma.product.findMany({
      where: { isActive: true },
      take: 8,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, title: true, slug: true, images: true,
        price: true, mrp: true, avgRating: true, reviewCount: true, badges: true,
      },
    })
  } catch { return [] }
}

export default async function HomePage() {
  const [featured, newArrivals] = await Promise.all([getFeaturedProducts(), getNewArrivals()])

  return (
    <>
      <StorefrontNav />
      <CartDrawer />
      <AuthModal />

      <main>
        {/* ── HERO ─────────────────────────────────────────────── */}
        <section style={{
          background: 'linear-gradient(135deg, #6C47FF 0%, #2E86DE 50%, #00C9A7 100%)',
          padding: '80px 24px 100px', textAlign: 'center', position: 'relative', overflow: 'hidden',
        }}>
          {/* Background blobs */}
          <div style={{ position: 'absolute', top: -100, right: -100, width: 400, height: 400, borderRadius: '50%', background: 'rgba(255,255,255,.06)', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', bottom: -120, left: -80, width: 300, height: 300, borderRadius: '50%', background: 'rgba(255,255,255,.04)', pointerEvents: 'none' }} />

          <div style={{ position: 'relative', maxWidth: 700, margin: '0 auto' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'rgba(255,255,255,.15)', borderRadius: 20, padding: '4px 14px', fontSize: 12, color: '#fff', marginBottom: 20, backdropFilter: 'blur(10px)' }}>
              🇮🇳 Free shipping above ₹499 · GST invoices · Easy returns
            </div>
            <h1 style={{ fontSize: 52, fontWeight: 800, color: '#fff', letterSpacing: -2, lineHeight: 1.1, marginBottom: 16 }}>
              Shop Everything<br />You Love
            </h1>
            <p style={{ fontSize: 18, color: 'rgba(255,255,255,.85)', marginBottom: 36, lineHeight: 1.7 }}>
              10,000+ products across 15 categories. Fast delivery, easy returns, and GST invoices for every order.
            </p>
            <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/products" style={{
                background: '#fff', color: '#6C47FF', padding: '14px 32px', borderRadius: 10,
                fontWeight: 700, fontSize: 15, textDecoration: 'none', transition: 'transform .15s',
              }}>
                Shop Now →
              </Link>
              <Link href="/products?featured=true" style={{
                background: 'rgba(255,255,255,.15)', color: '#fff', padding: '14px 32px', borderRadius: 10,
                fontWeight: 600, fontSize: 15, textDecoration: 'none', border: '1.5px solid rgba(255,255,255,.3)',
                backdropFilter: 'blur(10px)',
              }}>
                Featured Deals
              </Link>
            </div>

            {/* Trust badges */}
            <div style={{ display: 'flex', justifyContent: 'center', gap: 28, marginTop: 48, flexWrap: 'wrap' }}>
              {[
                { icon: '🔒', text: 'Secure Payments' },
                { icon: '🚚', text: 'Fast Delivery' },
                { icon: '↩️', text: 'Easy Returns' },
                { icon: '🧾', text: 'GST Invoices' },
              ].map(b => (
                <div key={b.text} style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'rgba(255,255,255,.85)', fontSize: 13 }}>
                  <span>{b.icon}</span> {b.text}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CATEGORIES GRID ──────────────────────────────────── */}
        <section style={{ padding: '60px 24px', maxWidth: 1200, margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: 36 }}>
            <h2 style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>Shop by Category</h2>
            <p style={{ color: '#888', marginTop: 6, fontSize: 15 }}>15 categories · Thousands of brands</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 12 }}>
            {CATEGORIES.map(cat => (
              <CategoryCard key={cat.slug} icon={cat.icon} name={cat.name} slug={cat.slug} color={cat.color} />
            ))}
          </div>
        </section>

        {/* ── FLASH SALE BANNER ────────────────────────────────── */}
        <section style={{ background: 'linear-gradient(135deg, #FF5A4E, #FFB800)', padding: '32px 24px', textAlign: 'center' }}>
          <div style={{ maxWidth: 800, margin: '0 auto' }}>
            <div style={{ fontSize: 13, color: 'rgba(255,255,255,.8)', marginBottom: 6 }}>LIMITED TIME OFFER</div>
            <h2 style={{ fontSize: 28, fontWeight: 800, color: '#fff', marginBottom: 8 }}>🔥 Flash Sale — Up to 70% Off</h2>
            <p style={{ color: 'rgba(255,255,255,.9)', marginBottom: 20 }}>Use code <strong>FLASH70</strong> at checkout</p>
            <Link href="/products?sort=popular" style={{
              background: '#fff', color: '#FF5A4E', padding: '12px 28px',
              borderRadius: 8, fontWeight: 700, textDecoration: 'none', fontSize: 14,
            }}>
              Shop Flash Sale →
            </Link>
          </div>
        </section>

        {/* ── FEATURED PRODUCTS ────────────────────────────────── */}
        {featured.length > 0 && (
          <section style={{ padding: '60px 24px', maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
              <div>
                <h2 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5 }}>Featured Products</h2>
                <p style={{ color: '#888', marginTop: 4, fontSize: 14 }}>Handpicked deals just for you</p>
              </div>
              <Link href="/products?featured=true" style={{ color: '#6C47FF', fontWeight: 600, textDecoration: 'none', fontSize: 14 }}>
                View all →
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
              {featured.map(p => <ProductCard key={p.id} product={{ ...p, price: Number(p.price), mrp: Number(p.mrp), avgRating: Number(p.avgRating) }} />)}
            </div>
          </section>
        )}

        {/* ── NEW ARRIVALS ─────────────────────────────────────── */}
        {newArrivals.length > 0 && (
          <section style={{ padding: '0 24px 60px', maxWidth: 1200, margin: '0 auto' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 }}>
              <div>
                <h2 style={{ fontSize: 26, fontWeight: 700, letterSpacing: -0.5 }}>New Arrivals</h2>
                <p style={{ color: '#888', marginTop: 4, fontSize: 14 }}>Fresh products added this week</p>
              </div>
              <Link href="/products?sort=newest" style={{ color: '#6C47FF', fontWeight: 600, textDecoration: 'none', fontSize: 14 }}>
                View all →
              </Link>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16 }}>
              {newArrivals.map(p => <ProductCard key={p.id} product={{ ...p, price: Number(p.price), mrp: Number(p.mrp), avgRating: Number(p.avgRating) }} />)}
            </div>
          </section>
        )}

        {/* ── RECOMMENDED FOR YOU (personalized / trending fallback) ── */}
        <section style={{ padding: '0 24px 60px', maxWidth: 1200, margin: '0 auto' }}>
          <RecommendationRail
            type="personalized"
            title="Recommended for you"
            subtitle="Picked based on your shopping activity"
            limit={10}
          />
        </section>

        {/* ── WHY EVEKARTSTORES ─────────────────────────────────── */}
        <section style={{ background: '#f7f7f5', padding: '60px 24px' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <h2 style={{ fontSize: 26, fontWeight: 700, textAlign: 'center', marginBottom: 40 }}>Why EveKart Stores?</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 20 }}>
              {[
                { icon: '⚡', title: 'Fast Delivery', desc: 'Orders shipped within 24 hours via Shiprocket. Track live.' },
                { icon: '🔒', title: 'Secure Payments', desc: 'Razorpay-powered. UPI, cards, EMI, wallets, COD.' },
                { icon: '↩️', title: 'Easy 7-Day Returns', desc: 'Self-service returns. Refund within 5–7 days.' },
                { icon: '🧾', title: 'GST Tax Invoices', desc: 'Auto-generated GST invoice for every order.' },
                { icon: '⭐', title: 'Verified Reviews', desc: 'Reviews from real buyers only. No fake ratings.' },
                { icon: '💬', title: '24/7 WhatsApp Support', desc: 'AI chatbot + human agents on WhatsApp.' },
              ].map(w => (
                <div key={w.title} style={{ background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, padding: 20 }}>
                  <div style={{ fontSize: 28, marginBottom: 10 }}>{w.icon}</div>
                  <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 6 }}>{w.title}</div>
                  <div style={{ fontSize: 13, color: '#888', lineHeight: 1.6 }}>{w.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── FOOTER ───────────────────────────────────────────── */}
        <footer style={{ background: '#1a1a2e', color: 'rgba(255,255,255,.7)', padding: '48px 24px 24px' }}>
          <div style={{ maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 32, marginBottom: 40 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 700, color: '#fff', marginBottom: 12 }}>
                  Eve<span style={{ color: '#6C47FF' }}>Kart</span> Stores
                </div>
                <p style={{ fontSize: 13, lineHeight: 1.7 }}>India's fast-growing multi-category e-commerce platform. 15 categories, 10,000+ products.</p>
                <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
                  {['WhatsApp', 'Instagram', 'Facebook'].map(s => (
                    <span key={s} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 6, border: '1px solid rgba(255,255,255,.2)', cursor: 'pointer' }}>{s}</span>
                  ))}
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#fff', marginBottom: 12, fontSize: 13 }}>Categories</div>
                {['Fashion', 'Electronics', 'Home & Furniture', 'Beauty & Care', 'Sports & Fitness'].map(c => (
                  <Link key={c} href={`/category/${c.toLowerCase().replace(/[^a-z]+/g, '-')}`}
                    style={{ display: 'block', fontSize: 13, color: 'rgba(255,255,255,.6)', textDecoration: 'none', marginBottom: 6 }}>
                    {c}
                  </Link>
                ))}
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#fff', marginBottom: 12, fontSize: 13 }}>Support</div>
                {['Contact Us', 'Shipping Policy', 'Return Policy', 'Track Your Order', 'FAQs'].map(l => (
                  <Link key={l} href={`/${l.toLowerCase().replace(/\s+/g, '-')}`}
                    style={{ display: 'block', fontSize: 13, color: 'rgba(255,255,255,.6)', textDecoration: 'none', marginBottom: 6 }}>
                    {l}
                  </Link>
                ))}
              </div>
              <div>
                <div style={{ fontWeight: 600, color: '#fff', marginBottom: 12, fontSize: 13 }}>Sell on EveKart</div>
                {['Become a Seller', 'Affiliate Program', 'Vendor Dashboard'].map(l => (
                  <Link key={l} href={`/${l.toLowerCase().replace(/\s+/g, '-')}`}
                    style={{ display: 'block', fontSize: 13, color: 'rgba(255,255,255,.6)', textDecoration: 'none', marginBottom: 6 }}>
                    {l}
                  </Link>
                ))}
                <div style={{ marginTop: 16, fontSize: 12, color: 'rgba(255,255,255,.4)', lineHeight: 1.7 }}>
                  GSTIN: {process.env.STORE_GSTIN ?? '27AAAAA0000A1Z5'}<br />
                  CIN: U52100MH2024PTC000001
                </div>
              </div>
            </div>
            <div style={{ borderTop: '1px solid rgba(255,255,255,.1)', paddingTop: 20, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: 12, color: 'rgba(255,255,255,.4)' }}>
              <span>© 2025 EveKart Stores. All rights reserved.</span>
              <div style={{ display: 'flex', gap: 16 }}>
                <Link href="/privacy-policy" style={{ color: 'rgba(255,255,255,.4)', textDecoration: 'none' }}>Privacy Policy</Link>
                <Link href="/terms" style={{ color: 'rgba(255,255,255,.4)', textDecoration: 'none' }}>Terms & Conditions</Link>
              </div>
            </div>
          </div>
        </footer>
      </main>
    </>
  )
}

// ── Product Card Component (Server) ──────────────────────────────
function ProductCard({ product }: { product: { id: string; title: string; slug: string; images: string[]; price: number; mrp: number; avgRating: number; reviewCount: number; badges: string[] } }) {
  const discount = product.mrp > 0 ? Math.round((1 - Number(product.price) / Number(product.mrp)) * 100) : 0
  return (
    <Link href={`/products/${product.slug}`} style={{ textDecoration: 'none', color: 'inherit', display: 'block' }}>
      <div className="product-card" style={{
        background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, overflow: 'hidden',
      }}>
        {/* Image */}
        <div style={{ aspectRatio: '1', background: '#f7f7f5', position: 'relative', overflow: 'hidden' }}>
          {product.images[0] ? (
            <img src={product.images[0]} alt={product.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, color: '#ddd' }}>📦</div>
          )}
          {product.badges.slice(0, 1).map(badge => (
            <span key={badge} style={{
              position: 'absolute', top: 8, left: 8, fontSize: 10, fontWeight: 700,
              padding: '3px 8px', borderRadius: 6,
              background: badge === 'NEW' ? '#00C9A7' : badge === 'HOT' ? '#FF5A4E' : badge === 'SALE' ? '#FFB800' : '#6C47FF',
              color: '#fff',
            }}>{badge}</span>
          ))}
          {discount >= 10 && (
            <span style={{ position: 'absolute', top: 8, right: 8, background: '#FF5A4E', color: '#fff', fontSize: 10, fontWeight: 700, padding: '3px 7px', borderRadius: 6 }}>
              -{discount}%
            </span>
          )}
        </div>
        {/* Info */}
        <div style={{ padding: '12px 14px 14px' }}>
          <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4, marginBottom: 6, color: '#1a1a1a', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
            {product.title}
          </div>
          {product.avgRating > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 8 }}>
              <span style={{ color: '#FFB800', fontSize: 12 }}>{'★'.repeat(Math.round(Number(product.avgRating)))}</span>
              <span style={{ fontSize: 11, color: '#888' }}>({product.reviewCount})</span>
            </div>
          )}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 16, fontWeight: 700 }}>₹{Number(product.price).toLocaleString('en-IN')}</span>
            {product.mrp > product.price && (
              <span style={{ fontSize: 12, color: '#aaa', textDecoration: 'line-through' }}>₹{Number(product.mrp).toLocaleString('en-IN')}</span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}
