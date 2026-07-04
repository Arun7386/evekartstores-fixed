'use client'
// src/components/store/CartDrawer.tsx
import { useCart } from '@/store'
import Link from 'next/link'
import RecommendationRail from '@/components/store/RecommendationRail'

export default function CartDrawer() {
  const cart = useCart()
  const { items, isOpen, closeCart, removeItem, updateQty, total } = cart

  const subtotal = total()
  const shipping = subtotal >= 499 ? 0 : 49
  const grandTotal = subtotal + shipping

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div
        style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', zIndex: 300, backdropFilter: 'blur(2px)' }}
        onClick={closeCart}
      />

      {/* Drawer */}
      <div style={{
        position: 'fixed', top: 0, right: 0, width: 420, height: '100vh',
        background: '#fff', zIndex: 301, display: 'flex', flexDirection: 'column',
        boxShadow: '-8px 0 40px rgba(0,0,0,.15)',
        animation: 'slideInRight .25s ease',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '18px 22px', borderBottom: '1px solid #e0dfdb' }}>
          <div>
            <div style={{ fontSize: 16, fontWeight: 700 }}>Your Cart</div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{items.length} item{items.length !== 1 ? 's' : ''}</div>
          </div>
          <button onClick={closeCart} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888', lineHeight: 1 }}>×</button>
        </div>

        {/* Items */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '16px 22px' }}>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', paddingTop: 60 }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>🛒</div>
              <div style={{ fontWeight: 600, marginBottom: 8 }}>Your cart is empty</div>
              <div style={{ fontSize: 13, color: '#888', marginBottom: 24 }}>Add products to get started</div>
              <button
                onClick={closeCart}
                style={{ background: '#6C47FF', color: '#fff', border: 'none', borderRadius: 8, padding: '10px 24px', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600 }}
              >
                Continue Shopping
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {items.map(item => {
                const itemTotal = item.price * item.quantity
                return (
                  <div key={`${item.productId}-${JSON.stringify(item.variantInfo ?? {})}`}
                    style={{ display: 'flex', gap: 12, padding: '12px 0', borderBottom: '1px solid #f0efeb' }}>
                    {/* Image */}
                    <div style={{ width: 72, height: 72, borderRadius: 8, overflow: 'hidden', flexShrink: 0, background: '#f7f7f5', border: '1px solid #e0dfdb' }}>
                      {item.image ? (
                        <img src={item.image} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>📦</div>
                      )}
                    </div>
                    {/* Details */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.4, marginBottom: 4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.title}
                      </div>
                      {item.variantInfo && Object.entries(item.variantInfo).length > 0 && (
                        <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>
                          {Object.entries(item.variantInfo).map(([k, v]) => `${k}: ${v}`).join(' · ')}
                        </div>
                      )}
                      <div style={{ fontSize: 14, fontWeight: 700, color: '#1a1a1a', marginBottom: 8 }}>
                        ₹{itemTotal.toLocaleString('en-IN')}
                        {item.mrp > item.price && (
                          <span style={{ fontSize: 11, color: '#aaa', textDecoration: 'line-through', marginLeft: 6, fontWeight: 400 }}>
                            ₹{(item.mrp * item.quantity).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      {/* Qty controls */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 0, border: '1px solid #e0dfdb', borderRadius: 7, overflow: 'hidden' }}>
                          <button
                            onClick={() => updateQty(item.productId, item.quantity - 1)}
                            style={{ width: 30, height: 30, border: 'none', background: '#f7f7f5', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            −
                          </button>
                          <span style={{ width: 32, textAlign: 'center', fontSize: 13, fontWeight: 600 }}>{item.quantity}</span>
                          <button
                            onClick={() => updateQty(item.productId, item.quantity + 1)}
                            style={{ width: 30, height: 30, border: 'none', background: '#f7f7f5', cursor: 'pointer', fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            +
                          </button>
                        </div>
                        <button
                          onClick={() => removeItem(item.productId)}
                          style={{ background: 'none', border: 'none', color: '#FF5A4E', cursor: 'pointer', fontSize: 12, padding: '4px 6px', fontFamily: 'inherit' }}>
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {/* Cart-aware cross-sell */}
          {items.length > 0 && (
            <div style={{ marginTop: 20, paddingTop: 16, borderTop: '1px solid #f0efeb' }}>
              <RecommendationRail
                type="cart"
                cartProductIds={items.map(i => i.productId)}
                title="Complete your order"
                limit={4}
                showAddToCart={true}
              />
            </div>
          )}
        </div>

        {/* Footer with totals */}
        {items.length > 0 && (
          <div style={{ borderTop: '1px solid #e0dfdb', padding: '18px 22px' }}>
            <div style={{ marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: '#888' }}>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
                <span style={{ color: '#888' }}>Shipping</span>
                <span style={{ color: shipping === 0 ? '#00C9A7' : '#1a1a1a' }}>
                  {shipping === 0 ? 'FREE' : `₹${shipping}`}
                </span>
              </div>
              {shipping > 0 && (
                <div style={{ fontSize: 11, color: '#888', marginBottom: 6 }}>
                  Add ₹{(499 - subtotal).toLocaleString('en-IN')} more for free shipping
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, fontWeight: 700, paddingTop: 10, borderTop: '1px solid #e0dfdb', marginTop: 6 }}>
                <span>Total</span>
                <span>₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>
            <Link
              href="/checkout"
              onClick={closeCart}
              style={{
                display: 'block', textAlign: 'center', background: '#6C47FF', color: '#fff',
                padding: '13px', borderRadius: 10, fontWeight: 700, fontSize: 15, textDecoration: 'none',
                marginBottom: 10,
              }}
            >
              Proceed to Checkout →
            </Link>
            <button
              onClick={closeCart}
              style={{ display: 'block', width: '100%', padding: '11px', borderRadius: 10, border: '1.5px solid #e0dfdb', background: 'transparent', color: '#444', fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}>
              Continue Shopping
            </button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes slideInRight { from { transform: translateX(100%); } to { transform: translateX(0); } }
      `}</style>
    </>
  )
}
