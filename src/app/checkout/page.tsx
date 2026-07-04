'use client'
// src/app/checkout/page.tsx
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useCart, useAuth } from '@/store'
import Script from 'next/script'

interface Address {
  id?: string
  name: string; phone: string; line1: string; line2: string
  city: string; state: string; pincode: string
}

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open(): void }
    fbq?: (...args: unknown[]) => void
    gtag?: (...args: unknown[]) => void
  }
}

const INDIAN_STATES = ['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu & Kashmir','Ladakh']

export default function CheckoutPage() {
  const router = useRouter()
  const cart = useCart()
  const auth = useAuth()
  const { items, total, clearCart } = cart

  const [address, setAddress] = useState<Address>({ name: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '' })
  const [savedAddresses, setSavedAddresses] = useState<Address[]>([])
  const [paymentMethod, setPaymentMethod] = useState<'RAZORPAY' | 'COD'>('RAZORPAY')
  const [couponCode, setCouponCode] = useState('')
  const [couponData, setCouponData] = useState<{ discount: number; freeShipping: boolean; message: string } | null>(null)
  const [couponError, setCouponError] = useState('')
  const [couponLoading, setCouponLoading] = useState(false)
  const [gstin, setGstin] = useState('')
  const [wantGstInvoice, setWantGstInvoice] = useState(false)
  const [placing, setPlacing] = useState(false)
  const [step, setStep] = useState<'address' | 'payment'>('address')

  const subtotal = total()
  const discount = couponData?.discount ?? 0
  const freeShipping = couponData?.freeShipping ?? false
  const shipping = (subtotal - discount) >= 499 || freeShipping ? 0 : 49
  const codCharge = paymentMethod === 'COD' ? 20 : 0
  const gstAmount = items.reduce((s, i) => {
    const base = i.price * i.quantity
    return s + (base * i.gstRate) / (100 + i.gstRate)
  }, 0)
  const grandTotal = subtotal - discount + shipping + codCharge

  useEffect(() => {
    if (!auth.user) { router.push('/') ; document.dispatchEvent(new Event('openAuthModal')) ; return }
    if (items.length === 0) router.push('/')
    // Pre-fill name + phone
    setAddress(a => ({ ...a, name: auth.user?.name ?? '', phone: auth.user?.phone ?? '' }))
    // Load saved addresses
    if (auth.token) {
      fetch('/api/auth/addresses', { headers: { Authorization: `Bearer ${auth.token}` } })
        .then(r => r.json())
        .then(d => { if (d.addresses?.length) { setSavedAddresses(d.addresses); setAddress(d.addresses[0]) } })
        .catch(() => {})
    }
  }, [auth.user, auth.token, items.length, router])

  async function validateCoupon() {
    if (!couponCode.trim()) return
    setCouponLoading(true); setCouponError('')
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` },
        body: JSON.stringify({ code: couponCode.toUpperCase(), cartTotal: subtotal }),
      })
      const data = await res.json()
      if (data.valid) setCouponData({ discount: data.discount, freeShipping: data.freeShipping, message: data.message })
      else { setCouponError(data.error); setCouponData(null) }
    } catch { setCouponError('Failed to validate coupon') }
    setCouponLoading(false)
  }

  async function placeOrder() {
    if (!address.name || !address.phone || !address.line1 || !address.city || !address.pincode) {
      alert('Please fill all address fields'); return
    }

    setPlacing(true)
    try {
      // Create address if not saved
      let addressId = (address as Address & { id?: string }).id
      if (!addressId) {
        const addrRes = await fetch('/api/auth/addresses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` },
          body: JSON.stringify(address),
        })
        const addrData = await addrRes.json()
        addressId = addrData.address.id
      }

      // Create order
      const orderRes = await fetch('/api/payment/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` },
        body: JSON.stringify({
          userId: auth.user!.id,
          addressId,
          items: items.map(i => ({ productId: i.productId, quantity: i.quantity, variantInfo: i.variantInfo })),
          couponCode: couponCode || undefined,
          paymentMethod,
          buyerGstin: wantGstInvoice ? gstin : undefined,
        }),
      })
      const orderData = await orderRes.json()
      if (!orderData.success) { alert(orderData.error ?? 'Failed to create order'); setPlacing(false); return }

      if (paymentMethod === 'COD') {
        // COD: go directly to success
        clearCart()
        window.gtag?.('event', 'purchase', { transaction_id: orderData.order.orderNumber, value: grandTotal, currency: 'INR' })
        window.fbq?.('track', 'Purchase', { value: grandTotal, currency: 'INR' })
        router.push(`/order-success?order=${orderData.order.orderNumber}`)
        return
      }

      // Razorpay payment
      const rp = new window.Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        order_id: orderData.order.razorpayOrderId,
        amount: Math.round(grandTotal * 100),
        currency: 'INR',
        name: 'EveKart Stores',
        description: `Order ${orderData.order.orderNumber}`,
        prefill: { name: auth.user!.name, contact: auth.user!.phone, email: auth.user?.email },
        theme: { color: '#6C47FF' },
        handler: async (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          const verifyRes = await fetch('/api/payment/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              orderId: orderData.order.id,
            }),
          })
          const verifyData = await verifyRes.json()
          if (verifyData.success) {
            clearCart()
            window.gtag?.('event', 'purchase', { transaction_id: orderData.order.orderNumber, value: grandTotal, currency: 'INR' })
            window.fbq?.('track', 'Purchase', { value: grandTotal, currency: 'INR' })
            router.push(`/order-success?order=${verifyData.orderNumber}`)
          } else {
            alert('Payment verification failed. Contact support.')
          }
        },
        modal: { ondismiss: () => setPlacing(false) },
      })
      rp.open()
    } catch (e) {
      console.error(e)
      alert('Something went wrong. Please try again.')
      setPlacing(false)
    }
  }

  const s: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#f7f7f5', fontFamily: 'system-ui, sans-serif' },
    header: { background: '#fff', borderBottom: '1px solid #e0dfdb', padding: '16px 24px', display: 'flex', alignItems: 'center', gap: 16 },
    body: { maxWidth: 1100, margin: '0 auto', padding: '32px 24px', display: 'grid', gridTemplateColumns: '1fr 360px', gap: 24, alignItems: 'start' },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, padding: 24, marginBottom: 16 },
    cardTitle: { fontSize: 16, fontWeight: 700, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 },
    label: { fontSize: 12, fontWeight: 600, color: '#666', marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #e0dfdb', fontSize: 14, fontFamily: 'inherit', outline: 'none', transition: 'border-color .15s' },
    grid2: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 },
    payOpt: { border: '1.5px solid #e0dfdb', borderRadius: 10, padding: '14px 16px', cursor: 'pointer', transition: 'all .15s', display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 },
    placeBtn: { width: '100%', padding: '14px', borderRadius: 10, border: 'none', background: '#6C47FF', color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', transition: 'opacity .15s' },
    summaryRow: { display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '7px 0', borderBottom: '1px solid #f0efeb' },
    totalRow: { display: 'flex', justifyContent: 'space-between', fontSize: 16, fontWeight: 700, padding: '12px 0', borderTop: '1.5px solid #e0dfdb', marginTop: 4 },
  }

  function inputFocus(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) { (e.target as HTMLElement).style.borderColor = '#6C47FF' }
  function inputBlur(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement>) { (e.target as HTMLElement).style.borderColor = '#e0dfdb' }

  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />
      <div style={s.page}>
        {/* Header */}
        <div style={s.header}>
          <a href="/" style={{ textDecoration: 'none', fontSize: 18, fontWeight: 800, color: '#1a1a1a' }}>
            Eve<span style={{ color: '#6C47FF' }}>Kart</span>
          </a>
          <span style={{ color: '#ddd' }}>›</span>
          <span style={{ fontSize: 14, color: '#888' }}>Secure Checkout</span>
          <span style={{ marginLeft: 'auto', fontSize: 13, color: '#00C9A7', fontWeight: 600 }}>🔒 100% Secure</span>
        </div>

        <div style={s.body}>
          {/* Left: Address + Payment */}
          <div>
            {/* Saved Addresses */}
            {savedAddresses.length > 0 && (
              <div style={s.card}>
                <div style={s.cardTitle}>📍 Saved Addresses</div>
                {savedAddresses.map((addr, i) => (
                  <div key={i} onClick={() => setAddress(addr)} style={{
                    border: `1.5px solid ${JSON.stringify(address) === JSON.stringify(addr) ? '#6C47FF' : '#e0dfdb'}`,
                    borderRadius: 8, padding: '12px 14px', cursor: 'pointer', marginBottom: 8, transition: 'border-color .15s',
                    background: JSON.stringify(address) === JSON.stringify(addr) ? 'rgba(108,71,255,.04)' : 'transparent',
                  }}>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>{addr.name} · {addr.phone}</div>
                    <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{addr.line1}, {addr.city}, {addr.state} — {addr.pincode}</div>
                  </div>
                ))}
                <button onClick={() => setSavedAddresses([])} style={{ background: 'none', border: 'none', color: '#6C47FF', cursor: 'pointer', fontSize: 13, fontWeight: 600, fontFamily: 'inherit', padding: 0 }}>
                  + Add new address
                </button>
              </div>
            )}

            {/* Address Form */}
            <div style={s.card}>
              <div style={s.cardTitle}>📦 Delivery Address</div>
              <div style={s.grid2}>
                <div>
                  <label style={s.label}>Full Name *</label>
                  <input style={s.input} value={address.name} onChange={e => setAddress(a => ({ ...a, name: e.target.value }))} onFocus={inputFocus} onBlur={inputBlur} placeholder="Rahul Sharma" />
                </div>
                <div>
                  <label style={s.label}>Phone *</label>
                  <input style={s.input} type="tel" maxLength={10} value={address.phone} onChange={e => setAddress(a => ({ ...a, phone: e.target.value.replace(/\D/g, '') }))} onFocus={inputFocus} onBlur={inputBlur} placeholder="9876543210" />
                </div>
              </div>
              <div style={{ marginBottom: 12 }}>
                <label style={s.label}>Address Line 1 *</label>
                <input style={s.input} value={address.line1} onChange={e => setAddress(a => ({ ...a, line1: e.target.value }))} onFocus={inputFocus} onBlur={inputBlur} placeholder="Flat/House No, Building, Street" />
              </div>
              <div style={{ marginBottom: 12 }}>
                <label style={s.label}>Address Line 2</label>
                <input style={s.input} value={address.line2} onChange={e => setAddress(a => ({ ...a, line2: e.target.value }))} onFocus={inputFocus} onBlur={inputBlur} placeholder="Area, Landmark (optional)" />
              </div>
              <div style={s.grid2}>
                <div>
                  <label style={s.label}>City *</label>
                  <input style={s.input} value={address.city} onChange={e => setAddress(a => ({ ...a, city: e.target.value }))} onFocus={inputFocus} onBlur={inputBlur} placeholder="Mumbai" />
                </div>
                <div>
                  <label style={s.label}>Pincode *</label>
                  <input style={s.input} type="tel" maxLength={6} value={address.pincode} onChange={e => setAddress(a => ({ ...a, pincode: e.target.value.replace(/\D/g, '') }))} onFocus={inputFocus} onBlur={inputBlur} placeholder="400001" />
                </div>
              </div>
              <div>
                <label style={s.label}>State *</label>
                <select style={s.input} value={address.state} onChange={e => setAddress(a => ({ ...a, state: e.target.value }))} onFocus={inputFocus} onBlur={inputBlur}>
                  <option value="">Select state</option>
                  {INDIAN_STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>

            {/* Payment Method */}
            <div style={s.card}>
              <div style={s.cardTitle}>💳 Payment Method</div>
              <div onClick={() => setPaymentMethod('RAZORPAY')} style={{ ...s.payOpt, borderColor: paymentMethod === 'RAZORPAY' ? '#6C47FF' : '#e0dfdb', background: paymentMethod === 'RAZORPAY' ? 'rgba(108,71,255,.04)' : '#fff' }}>
                <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${paymentMethod === 'RAZORPAY' ? '#6C47FF' : '#ccc'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {paymentMethod === 'RAZORPAY' && <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#6C47FF' }} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>💳 Pay Online</div>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>UPI · Debit/Credit Card · Net Banking · EMI · Wallets</div>
                </div>
                <div style={{ display: 'flex', gap: 4 }}>
                  {['UPI', 'Visa', 'MC'].map(m => <span key={m} style={{ fontSize: 10, padding: '2px 6px', background: '#f0efeb', borderRadius: 4, fontWeight: 600 }}>{m}</span>)}
                </div>
              </div>
              <div onClick={() => setPaymentMethod('COD')} style={{ ...s.payOpt, borderColor: paymentMethod === 'COD' ? '#6C47FF' : '#e0dfdb', background: paymentMethod === 'COD' ? 'rgba(108,71,255,.04)' : '#fff' }}>
                <div style={{ width: 18, height: 18, borderRadius: '50%', border: `2px solid ${paymentMethod === 'COD' ? '#6C47FF' : '#ccc'}`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {paymentMethod === 'COD' && <div style={{ width: 9, height: 9, borderRadius: '50%', background: '#6C47FF' }} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14 }}>🤝 Cash on Delivery</div>
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>Pay when your order arrives · +₹20 COD fee</div>
                </div>
              </div>

              {/* GST Invoice */}
              <div style={{ marginTop: 16, padding: '12px 14px', background: '#f7f7f5', borderRadius: 8 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, fontWeight: 500 }}>
                  <input type="checkbox" checked={wantGstInvoice} onChange={e => setWantGstInvoice(e.target.checked)} />
                  I need a GST invoice for this purchase
                </label>
                {wantGstInvoice && (
                  <input style={{ ...s.input, marginTop: 10 }} placeholder="Enter your GSTIN" value={gstin} onChange={e => setGstin(e.target.value.toUpperCase())} onFocus={inputFocus} onBlur={inputBlur} />
                )}
              </div>
            </div>
          </div>

          {/* Right: Order Summary */}
          <div style={{ position: 'sticky', top: 24 }}>
            <div style={s.card}>
              <div style={s.cardTitle}>🛒 Order Summary ({items.length} items)</div>

              {/* Items */}
              <div style={{ marginBottom: 20 }}>
                {items.map(item => (
                  <div key={item.productId} style={{ display: 'flex', gap: 10, paddingBottom: 12, marginBottom: 12, borderBottom: '1px solid #f0efeb' }}>
                    <div style={{ width: 56, height: 56, borderRadius: 7, overflow: 'hidden', flexShrink: 0, border: '1px solid #e0dfdb', background: '#f7f7f5' }}>
                      {item.image && <img src={item.image} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.4, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{item.title}</div>
                      <div style={{ fontSize: 11, color: '#888', margin: '2px 0' }}>Qty: {item.quantity}</div>
                      <div style={{ fontSize: 13, fontWeight: 700 }}>₹{(item.price * item.quantity).toLocaleString('en-IN')}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon */}
              <div style={{ marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    style={{ ...s.input, flex: 1 }}
                    placeholder="Coupon code"
                    value={couponCode}
                    onChange={e => { setCouponCode(e.target.value.toUpperCase()); setCouponData(null); setCouponError('') }}
                    onFocus={inputFocus} onBlur={inputBlur}
                  />
                  <button onClick={validateCoupon} disabled={couponLoading || !couponCode}
                    style={{ padding: '10px 16px', borderRadius: 8, border: 'none', background: '#6C47FF', color: '#fff', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, opacity: couponLoading ? 0.7 : 1 }}>
                    {couponLoading ? '...' : 'Apply'}
                  </button>
                </div>
                {couponData && <div style={{ fontSize: 12, color: '#00C9A7', marginTop: 6, fontWeight: 600 }}>✅ {couponData.message}</div>}
                {couponError && <div style={{ fontSize: 12, color: '#FF5A4E', marginTop: 6 }}>⚠️ {couponError}</div>}
              </div>

              {/* Totals */}
              <div>
                <div style={s.summaryRow}><span style={{ color: '#888' }}>Subtotal</span><span>₹{subtotal.toLocaleString('en-IN')}</span></div>
                {discount > 0 && <div style={{ ...s.summaryRow, color: '#00C9A7' }}><span>Coupon Discount</span><span>-₹{discount.toLocaleString('en-IN')}</span></div>}
                <div style={s.summaryRow}><span style={{ color: '#888' }}>GST (included)</span><span>₹{gstAmount.toFixed(0)}</span></div>
                <div style={s.summaryRow}><span style={{ color: '#888' }}>Shipping</span><span style={{ color: shipping === 0 ? '#00C9A7' : '#1a1a1a' }}>{shipping === 0 ? 'FREE' : `₹${shipping}`}</span></div>
                {codCharge > 0 && <div style={s.summaryRow}><span style={{ color: '#888' }}>COD Fee</span><span>₹{codCharge}</span></div>}
                <div style={s.totalRow}><span>Total</span><span style={{ color: '#6C47FF' }}>₹{grandTotal.toLocaleString('en-IN')}</span></div>
              </div>

              <button onClick={placeOrder} disabled={placing} style={{ ...s.placeBtn, opacity: placing ? 0.7 : 1, marginTop: 16 }}>
                {placing ? '⏳ Processing...' : paymentMethod === 'COD' ? '✅ Place Order (COD)' : `🔒 Pay ₹${grandTotal.toLocaleString('en-IN')}`}
              </button>

              <div style={{ textAlign: 'center', fontSize: 11, color: '#aaa', marginTop: 12 }}>
                🔒 256-bit SSL encrypted · Powered by Razorpay
              </div>
            </div>

            {/* Trust icons */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[{ i: '↩️', t: '7-day Returns' }, { i: '🚚', t: 'Fast Delivery' }, { i: '🧾', t: 'GST Invoice' }, { i: '📞', t: '24/7 Support' }].map(b => (
                <div key={b.t} style={{ background: '#fff', border: '1px solid #e0dfdb', borderRadius: 8, padding: '10px', textAlign: 'center', fontSize: 12 }}>
                  <div style={{ fontSize: 18, marginBottom: 3 }}>{b.i}</div>
                  {b.t}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
