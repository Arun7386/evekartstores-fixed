'use client'
// src/app/order-success/page.tsx
import { useEffect, useState, useRef, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

function Confetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = canvasRef.current!
    const ctx = canvas.getContext('2d')!
    canvas.width = window.innerWidth
    canvas.height = window.innerHeight
    const pieces: { x: number; y: number; vx: number; vy: number; color: string; size: number; angle: number; spin: number }[] = []
    const colors = ['#6C47FF', '#FF5A4E', '#00C9A7', '#FFB800', '#2E86DE']
    for (let i = 0; i < 120; i++) {
      pieces.push({
        x: Math.random() * canvas.width, y: -20,
        vx: (Math.random() - 0.5) * 4, vy: Math.random() * 4 + 2,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 8 + 4, angle: Math.random() * 360, spin: (Math.random() - 0.5) * 8,
      })
    }
    let frame: number
    let running = true
    function draw() {
      if (!running) return
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      pieces.forEach(p => {
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate((p.angle * Math.PI) / 180)
        ctx.fillStyle = p.color
        ctx.globalAlpha = Math.max(0, 1 - p.y / canvas.height)
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.5)
        ctx.restore()
        p.x += p.vx; p.y += p.vy; p.angle += p.spin; p.vy += 0.05
      })
      frame = requestAnimationFrame(draw)
    }
    draw()
    const t = setTimeout(() => { running = false; cancelAnimationFrame(frame) }, 5000)
    return () => { running = false; cancelAnimationFrame(frame); clearTimeout(t) }
  }, [])
  return <canvas ref={canvasRef} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 100 }} />
}

interface OrderDetail {
  orderNumber: string
  grandTotal: number
  paymentMethod: string
  estimatedDelivery: string
  items: Array<{ title: string; quantity: number; image: string }>
  address: { name: string; city: string; state: string; pincode: string }
}

function OrderSuccessContent() {
  const params = useSearchParams()
  const orderNum = params.get('order')
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [showConfetti, setShowConfetti] = useState(true)

  useEffect(() => {
    if (!orderNum) return
    fetch(`/api/orders/${orderNum}`)
      .then(r => r.json())
      .then(d => setOrder(d.order))
      .catch(() => {})
    const t = setTimeout(() => setShowConfetti(false), 5000)
    return () => clearTimeout(t)
  }, [orderNum])

  const s: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#f7f7f5', fontFamily: 'system-ui, sans-serif', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 20, padding: '40px 36px', maxWidth: 560, width: '100%', textAlign: 'center', animation: 'slideUp .4s ease' },
    successIcon: { width: 80, height: 80, background: 'linear-gradient(135deg, #00C9A7, #6C47FF)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', fontSize: 36 },
    h1: { fontSize: 28, fontWeight: 800, letterSpacing: -0.5, marginBottom: 8 },
    sub: { fontSize: 15, color: '#888', lineHeight: 1.6, marginBottom: 28 },
    infoBox: { background: '#f7f7f5', borderRadius: 12, padding: '16px 20px', marginBottom: 20, textAlign: 'left' },
    infoRow: { display: 'flex', justifyContent: 'space-between', fontSize: 13, padding: '5px 0', borderBottom: '1px solid #e0dfdb' },
    btn: { display: 'block', width: '100%', padding: '13px', borderRadius: 10, fontWeight: 700, fontSize: 15, textDecoration: 'none', textAlign: 'center', marginBottom: 10, transition: 'opacity .15s' },
    step: { display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' },
    stepDot: { width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, flexShrink: 0 },
  }

  return (
    <div style={s.page}>
      {showConfetti && <Confetti />}
      <div style={s.card}>
        <div style={s.successIcon}>✅</div>
        <h1 style={s.h1}>Order Placed! 🎉</h1>
        <p style={s.sub}>
          {order ? `Thank you! Your order #${order.orderNumber} has been confirmed.` : `Thank you! Your order #${orderNum} has been confirmed.`}
          <br />We'll send you updates on WhatsApp and Email.
        </p>

        {order && (
          <div style={s.infoBox}>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 }}>Order Details</div>
            <div style={s.infoRow}><span style={{ color: '#888' }}>Order Number</span><span style={{ fontWeight: 700, color: '#6C47FF' }}>#{order.orderNumber}</span></div>
            <div style={s.infoRow}><span style={{ color: '#888' }}>Amount Paid</span><span style={{ fontWeight: 700 }}>₹{Number(order.grandTotal).toLocaleString('en-IN')}</span></div>
            <div style={s.infoRow}><span style={{ color: '#888' }}>Payment</span><span>{order.paymentMethod}</span></div>
            {order.address && (
              <div style={{ ...s.infoRow, border: 'none' }}>
                <span style={{ color: '#888' }}>Delivering to</span>
                <span style={{ textAlign: 'right' }}>{order.address.city}, {order.address.state} {order.address.pincode}</span>
              </div>
            )}
          </div>
        )}

        {/* Delivery Timeline */}
        <div style={{ ...s.infoBox, marginBottom: 28 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 12 }}>What Happens Next</div>
          {[
            { label: 'Order Confirmed', desc: 'Just now', color: '#00C9A7', done: true },
            { label: 'Being Packed', desc: 'Within 12 hours', color: '#6C47FF', done: false },
            { label: 'Shipped', desc: 'Tomorrow', color: '#2E86DE', done: false },
            { label: 'Out for Delivery', desc: 'In 2–3 days', color: '#FFB800', done: false },
            { label: 'Delivered', desc: 'In 4–5 days', color: '#00C9A7', done: false },
          ].map((step, i) => (
            <div key={i} style={s.step}>
              <div style={{ ...s.stepDot, background: step.done ? step.color : '#f0efeb', color: step.done ? '#fff' : '#aaa' }}>
                {step.done ? '✓' : i + 1}
              </div>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: step.done ? '#1a1a1a' : '#888' }}>{step.label}</div>
                <div style={{ fontSize: 11, color: '#aaa' }}>{step.desc}</div>
              </div>
            </div>
          ))}
        </div>

        <Link href={`/account/orders`} style={{ ...s.btn, background: '#6C47FF', color: '#fff' }}>
          📦 Track Your Order
        </Link>
        <Link href="/" style={{ ...s.btn, background: '#f7f7f5', color: '#444', border: '1px solid #e0dfdb' }}>
          🛍 Continue Shopping
        </Link>

        <div style={{ marginTop: 20, padding: '14px 16px', background: 'rgba(0,201,167,.06)', borderRadius: 10, border: '1px solid rgba(0,201,167,.2)' }}>
          <div style={{ fontSize: 13, color: '#007A65', fontWeight: 600, marginBottom: 4 }}>🎁 You earned loyalty points!</div>
          <div style={{ fontSize: 12, color: '#888' }}>
            Points will be credited to your account after delivery. Use them on your next order!
          </div>
        </div>
      </div>
    </div>
  )
}

export default function OrderSuccessPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui' }}>Loading...</div>}>
      <OrderSuccessContent />
    </Suspense>
  )
}
