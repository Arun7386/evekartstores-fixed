'use client'
// src/app/account/page.tsx
import { useState, useEffect } from 'react'
import { useAuth, useWishlist } from '@/store'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import StorefrontNav from '@/components/layout/StorefrontNav'
import CartDrawer from '@/components/store/CartDrawer'
import AuthModal from '@/components/store/AuthModal'

interface Order {
  id: string; orderNumber: string; createdAt: string; grandTotal: number
  fulfillmentStatus: string; paymentStatus: string; items: Array<{ title: string; image: string; quantity: number }>
  awbCode?: string; trackingUrl?: string
}

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  UNFULFILLED: { bg: '#FFB80018', color: '#8A6A00' },
  PROCESSING: { bg: '#2E86DE18', color: '#1A5FA8' },
  SHIPPED: { bg: '#6C47FF18', color: '#5030CC' },
  DELIVERED: { bg: '#00C9A718', color: '#007A65' },
  CANCELLED: { bg: '#FF5A4E18', color: '#C0392B' },
}

type Tab = 'orders' | 'wishlist' | 'profile' | 'loyalty'

export default function AccountPage() {
  const router = useRouter()
  const auth = useAuth()
  const wishlist = useWishlist()
  const [tab, setTab] = useState<Tab>('orders')
  const [orders, setOrders] = useState<Order[]>([])
  const [loyaltyHistory, setLoyaltyHistory] = useState<Array<{ points: number; reason: string; createdAt: string }>>([])
  const [profileForm, setProfileForm] = useState({ name: '', email: '' })
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState('')

  useEffect(() => {
    if (!auth.user && !auth.token) { router.push('/'); document.dispatchEvent(new Event('openAuthModal')); return }
    setProfileForm({ name: auth.user?.name ?? '', email: auth.user?.email ?? '' })
    if (auth.token) {
      fetch(`/api/orders?userId=${auth.user?.id}&limit=20`, { headers: { Authorization: `Bearer ${auth.token}` } })
        .then(r => r.json()).then(d => setOrders(d.orders ?? [])).catch(() => {})
      fetch('/api/auth/loyalty', { headers: { Authorization: `Bearer ${auth.token}` } })
        .then(r => r.json()).then(d => setLoyaltyHistory(d.history ?? [])).catch(() => {})
    }
  }, [auth.user, auth.token, router])

  async function saveProfile() {
    setSaving(true)
    await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` },
      body: JSON.stringify(profileForm),
    })
    if (auth.user) auth.setUser({ ...auth.user, ...profileForm }, auth.token!)
    setSaveMsg('Profile updated!'); setSaving(false)
    setTimeout(() => setSaveMsg(''), 2500)
  }

  const s: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#f7f7f5', fontFamily: 'system-ui, sans-serif' },
    body: { maxWidth: 1000, margin: '0 auto', padding: '32px 24px', display: 'grid', gridTemplateColumns: '220px 1fr', gap: 24, alignItems: 'start' },
    sidebar: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, overflow: 'hidden', position: 'sticky', top: 24 },
    userCard: { padding: '24px 20px', borderBottom: '1px solid #e0dfdb', textAlign: 'center' },
    tabBtn: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 18px', border: 'none', background: 'transparent', width: '100%', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 500, textAlign: 'left', transition: 'all .15s' },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, padding: 24, marginBottom: 14 },
    orderCard: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, padding: 16, marginBottom: 12 },
    badge: { fontSize: 11, padding: '3px 9px', borderRadius: 10, fontWeight: 600, display: 'inline-block' },
    input: { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #e0dfdb', fontSize: 14, fontFamily: 'inherit', outline: 'none', marginBottom: 12 },
    btn: { padding: '10px 22px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 },
  }

  if (!auth.user) return (
    <>
      <StorefrontNav /><CartDrawer /><AuthModal />
      <div style={{ textAlign: 'center', padding: '80px 24px', fontFamily: 'system-ui' }}>
        <div style={{ fontSize: 36, marginBottom: 16 }}>👤</div>
        <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 8 }}>Please login to view your account</div>
        <button onClick={() => document.dispatchEvent(new Event('openAuthModal'))} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '12px 28px', fontSize: 14 }}>Login / Sign Up</button>
      </div>
    </>
  )

  return (
    <>
      <StorefrontNav /><CartDrawer /><AuthModal />
      <div style={s.page}>
        <div style={s.body}>
          {/* Sidebar */}
          <div style={s.sidebar}>
            <div style={s.userCard}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'linear-gradient(135deg, #6C47FF, #2E86DE)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 700, color: '#fff', margin: '0 auto 12px' }}>
                {(auth.user.name ?? 'U')[0].toUpperCase()}
              </div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>{auth.user.name ?? 'User'}</div>
              <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{auth.user.phone}</div>
              <div style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 4, background: '#FFB80015', borderRadius: 20, padding: '4px 12px', fontSize: 12, fontWeight: 600, color: '#8A6A00' }}>
                ⭐ {auth.user.loyaltyPoints} points
              </div>
            </div>
            {([
              { id: 'orders', icon: '📦', label: 'My Orders' },
              { id: 'wishlist', icon: '🤍', label: 'Wishlist' },
              { id: 'loyalty', icon: '⭐', label: 'Loyalty Points' },
              { id: 'profile', icon: '👤', label: 'Profile' },
            ] as { id: Tab; icon: string; label: string }[]).map(item => (
              <button key={item.id} onClick={() => setTab(item.id)}
                style={{ ...s.tabBtn, background: tab === item.id ? 'rgba(108,71,255,.08)' : 'transparent', color: tab === item.id ? '#6C47FF' : '#555', fontWeight: tab === item.id ? 700 : 500, borderLeft: tab === item.id ? '3px solid #6C47FF' : '3px solid transparent' }}>
                <span>{item.icon}</span>{item.label}
              </button>
            ))}
            <button onClick={() => { auth.logout(); router.push('/') }}
              style={{ ...s.tabBtn, color: '#FF5A4E', borderTop: '1px solid #f0efeb', marginTop: 4 }}>
              <span>🚪</span> Logout
            </button>
          </div>

          {/* Content */}
          <div>
            {/* Orders */}
            {tab === 'orders' && (
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>My Orders ({orders.length})</div>
                {orders.length === 0 ? (
                  <div style={{ ...s.card, textAlign: 'center', padding: '48px 24px' }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>📦</div>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>No orders yet</div>
                    <div style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>Start shopping to see your orders here</div>
                    <Link href="/" style={{ ...s.btn, background: '#6C47FF', color: '#fff', textDecoration: 'none', padding: '11px 24px', borderRadius: 8 }}>Shop Now</Link>
                  </div>
                ) : orders.map(order => {
                  const statusColors = STATUS_COLORS[order.fulfillmentStatus] ?? { bg: '#f0efeb', color: '#666' }
                  return (
                    <div key={order.id} style={s.orderCard}>
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                        <div>
                          <div style={{ fontWeight: 700, color: '#6C47FF', fontSize: 14 }}>#{order.orderNumber}</div>
                          <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, fontSize: 15 }}>₹{Number(order.grandTotal).toLocaleString('en-IN')}</div>
                          <span style={{ ...s.badge, ...statusColors, marginTop: 4 }}>{order.fulfillmentStatus.replace(/_/g, ' ')}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                        {order.items?.slice(0, 4).map((item, i) => (
                          <div key={i} style={{ width: 52, height: 52, borderRadius: 7, overflow: 'hidden', border: '1px solid #e0dfdb', background: '#f7f7f5', flexShrink: 0 }}>
                            {item.image && <img src={item.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                          </div>
                        ))}
                        {(order.items?.length ?? 0) > 4 && (
                          <div style={{ width: 52, height: 52, borderRadius: 7, background: '#f0efeb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, color: '#666', fontWeight: 600 }}>
                            +{order.items.length - 4}
                          </div>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        {order.awbCode && (
                          <a href={order.trackingUrl ?? '#'} target="_blank" rel="noopener noreferrer"
                            style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF', textDecoration: 'none', padding: '7px 14px' }}>
                            📍 Track Order
                          </a>
                        )}
                        <Link href={`/api/orders/${order.id}/invoice`} target="_blank"
                          style={{ ...s.btn, background: '#f0efeb', color: '#444', textDecoration: 'none', padding: '7px 14px' }}>
                          🧾 GST Invoice
                        </Link>
                        {order.fulfillmentStatus === 'DELIVERED' && (
                          <button style={{ ...s.btn, background: '#FFB80018', color: '#8A6A00', padding: '7px 14px' }}>Return / Exchange</button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Wishlist */}
            {tab === 'wishlist' && (
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Wishlist ({wishlist.ids.length} items)</div>
                {wishlist.ids.length === 0 ? (
                  <div style={{ ...s.card, textAlign: 'center', padding: '48px 24px' }}>
                    <div style={{ fontSize: 48, marginBottom: 12 }}>🤍</div>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>Your wishlist is empty</div>
                    <div style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>Save products you love by clicking the heart icon</div>
                    <Link href="/" style={{ ...s.btn, background: '#6C47FF', color: '#fff', textDecoration: 'none', padding: '11px 24px', borderRadius: 8 }}>Explore Products</Link>
                  </div>
                ) : (
                  <div style={{ ...s.card }}>
                    <div style={{ fontSize: 13, color: '#888' }}>
                      {wishlist.ids.length} products saved. Visit each product page to add them to your cart.
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
                      {wishlist.ids.map(id => (
                        <div key={id} style={{ background: '#f7f7f5', borderRadius: 8, padding: '8px 12px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontFamily: 'monospace', color: '#888', fontSize: 10 }}>{id.slice(0,8)}...</span>
                          <button onClick={() => wishlist.toggle(id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 14 }}>❤️</button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Loyalty */}
            {tab === 'loyalty' && (
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>Loyalty Points</div>
                <div style={{ ...s.card, background: 'linear-gradient(135deg, #6C47FF, #2E86DE)', border: 'none', color: '#fff', marginBottom: 16 }}>
                  <div style={{ fontSize: 13, opacity: 0.8, marginBottom: 4 }}>Total Points Balance</div>
                  <div style={{ fontSize: 48, fontWeight: 800 }}>{auth.user.loyaltyPoints}</div>
                  <div style={{ fontSize: 13, opacity: 0.8, marginTop: 4 }}>= ₹{Math.floor(auth.user.loyaltyPoints / 10)} discount (100 pts = ₹10)</div>
                </div>
                <div style={s.card}>
                  <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>How to Earn Points</div>
                  {[
                    { icon: '🛒', action: 'Place an order', points: '1 point per ₹10 spent' },
                    { icon: '⭐', action: 'Write a product review', points: '50 points' },
                    { icon: '👥', action: 'Refer a friend', points: '100 points (after their first order)' },
                    { icon: '📱', action: 'First app install', points: '25 points' },
                  ].map(item => (
                    <div key={item.action} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid #f0efeb' }}>
                      <span style={{ fontSize: 20 }}>{item.icon}</span>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: 13, fontWeight: 500 }}>{item.action}</div>
                        <div style={{ fontSize: 12, color: '#888' }}>{item.points}</div>
                      </div>
                    </div>
                  ))}
                </div>
                {loyaltyHistory.length > 0 && (
                  <div style={s.card}>
                    <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 14 }}>Points History</div>
                    {loyaltyHistory.map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0efeb', fontSize: 13 }}>
                        <span style={{ color: '#555' }}>{item.reason}</span>
                        <span style={{ fontWeight: 700, color: item.points > 0 ? '#00C9A7' : '#FF5A4E' }}>
                          {item.points > 0 ? '+' : ''}{item.points}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Profile */}
            {tab === 'profile' && (
              <div>
                <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 20 }}>My Profile</div>
                <div style={s.card}>
                  <div style={{ marginBottom: 10 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#666', display: 'block', marginBottom: 5 }}>Full Name</label>
                    <input style={s.input} value={profileForm.name} onChange={e => setProfileForm(f => ({ ...f, name: e.target.value }))} placeholder="Your full name" />
                  </div>
                  <div style={{ marginBottom: 10 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#666', display: 'block', marginBottom: 5 }}>Email Address</label>
                    <input style={s.input} type="email" value={profileForm.email} onChange={e => setProfileForm(f => ({ ...f, email: e.target.value }))} placeholder="your@email.com" />
                  </div>
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#666', display: 'block', marginBottom: 5 }}>Mobile Number</label>
                    <input style={{ ...s.input, background: '#f7f7f5', color: '#888' }} value={`+91 ${auth.user.phone}`} disabled />
                    <div style={{ fontSize: 11, color: '#aaa', marginTop: 4 }}>Phone number cannot be changed</div>
                  </div>
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ fontSize: 12, fontWeight: 600, color: '#666', display: 'block', marginBottom: 5 }}>Your Referral Code</label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                      <div style={{ flex: 1, padding: '10px 14px', background: '#f7f7f5', borderRadius: 8, fontFamily: 'monospace', fontSize: 16, fontWeight: 700, color: '#6C47FF', letterSpacing: 2, border: '1px solid #e0dfdb' }}>
                        {auth.user.referralCode}
                      </div>
                      <button onClick={() => navigator.clipboard.writeText(auth.user!.referralCode)}
                        style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF' }}>
                        Copy
                      </button>
                    </div>
                    <div style={{ fontSize: 12, color: '#888', marginTop: 6 }}>Share this code and earn ₹100 when your friend places their first order</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <button onClick={saveProfile} disabled={saving}
                      style={{ ...s.btn, background: '#6C47FF', color: '#fff', opacity: saving ? 0.7 : 1 }}>
                      {saving ? 'Saving...' : 'Save Profile'}
                    </button>
                    {saveMsg && <span style={{ fontSize: 13, color: '#00C9A7', fontWeight: 600 }}>✅ {saveMsg}</span>}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
