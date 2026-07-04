'use client'
// src/app/track/[awb]/page.tsx
import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface TrackingEvent { status: string; location?: string; timestamp: string; description: string }
interface TrackingData {
  awb: string; courier: string; status: string
  estimatedDelivery: string; events: TrackingEvent[]
  orderNumber: string
}

const STATUS_STEPS = ['Order Confirmed', 'Picked Up', 'In Transit', 'Out for Delivery', 'Delivered']

export default function TrackOrderPage() {
  const { awb } = useParams<{ awb: string }>()
  const [data, setData] = useState<TrackingData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!awb) return
    fetch(`/api/shipping/track/${awb}`)
      .then(r => r.json())
      .then(d => { if (d.error) setError(d.error); else setData(d.tracking) })
      .catch(() => setError('Failed to load tracking info'))
      .finally(() => setLoading(false))
  }, [awb])

  const s: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#f7f7f5', fontFamily: 'system-ui, sans-serif', padding: '40px 24px' },
    container: { maxWidth: 700, margin: '0 auto' },
    header: { textAlign: 'center', marginBottom: 32 },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 16, padding: 28, marginBottom: 20 },
    progressWrap: { display: 'flex', alignItems: 'center', marginBottom: 32, position: 'relative' as const },
    step: { flex: 1, textAlign: 'center' as const, position: 'relative' as const },
    stepCircle: { width: 36, height: 36, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', fontSize: 14, fontWeight: 700, position: 'relative' as const, zIndex: 2 },
    stepLine: { position: 'absolute' as const, top: 18, left: 0, right: 0, height: 2, zIndex: 1 },
    eventItem: { display: 'flex', gap: 14, padding: '14px 0', borderBottom: '1px solid #f0efeb' },
    eventDot: { width: 10, height: 10, borderRadius: '50%', background: '#6C47FF', marginTop: 5, flexShrink: 0 },
  }

  const currentStepIndex = data ? STATUS_STEPS.findIndex(s => s.toLowerCase().includes(data.status.toLowerCase().split('_')[0])) : -1

  return (
    <div style={s.page}>
      <div style={s.container}>
        <div style={s.header}>
          <Link href="/" style={{ fontSize: 20, fontWeight: 800, textDecoration: 'none', color: '#1a1a1a' }}>
            Eve<span style={{ color: '#6C47FF' }}>Kart</span> Stores
          </Link>
          <div style={{ fontSize: 14, color: '#888', marginTop: 8 }}>Track Your Order</div>
        </div>

        {loading ? (
          <div style={{ ...s.card, textAlign: 'center', padding: 60 }}>
            <div className="spinner" style={{ width: 32, height: 32, border: '3px solid #e0dfdb', borderTopColor: '#6C47FF', borderRadius: '50%', margin: '0 auto' }} />
            <div style={{ marginTop: 16, color: '#888' }}>Fetching tracking details...</div>
          </div>
        ) : error ? (
          <div style={{ ...s.card, textAlign: 'center', padding: 48 }}>
            <div style={{ fontSize: 40, marginBottom: 14 }}>📦</div>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>Tracking information not found</div>
            <div style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>{error}</div>
            <Link href="/account/orders" style={{ color: '#6C47FF', fontWeight: 600, textDecoration: 'none', fontSize: 14 }}>View your orders →</Link>
          </div>
        ) : data && (
          <>
            <div style={s.card}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
                <div>
                  <div style={{ fontSize: 12, color: '#888' }}>Order #{data.orderNumber}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, marginTop: 2 }}>AWB: {data.awb}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 12, color: '#888' }}>Courier Partner</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: '#6C47FF' }}>{data.courier}</div>
                </div>
              </div>

              {/* Progress bar */}
              <div style={s.progressWrap}>
                <div style={{ ...s.stepLine, background: '#e0dfdb' }} />
                <div style={{ ...s.stepLine, background: '#00C9A7', width: `${(currentStepIndex / (STATUS_STEPS.length - 1)) * 100}%` }} />
                {STATUS_STEPS.map((step, i) => (
                  <div key={step} style={s.step}>
                    <div style={{ ...s.stepCircle, background: i <= currentStepIndex ? '#00C9A7' : '#fff', border: `2px solid ${i <= currentStepIndex ? '#00C9A7' : '#e0dfdb'}`, color: i <= currentStepIndex ? '#fff' : '#aaa' }}>
                      {i <= currentStepIndex ? '✓' : i + 1}
                    </div>
                    <div style={{ fontSize: 10, color: i <= currentStepIndex ? '#1a1a1a' : '#aaa', fontWeight: i === currentStepIndex ? 700 : 400, lineHeight: 1.3 }}>{step}</div>
                  </div>
                ))}
              </div>

              <div style={{ background: '#f7f7f5', borderRadius: 10, padding: '14px 18px', textAlign: 'center' }}>
                <div style={{ fontSize: 13, color: '#888' }}>Estimated Delivery</div>
                <div style={{ fontSize: 18, fontWeight: 700, color: '#6C47FF', marginTop: 2 }}>{data.estimatedDelivery}</div>
              </div>
            </div>

            {/* Timeline */}
            <div style={s.card}>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Tracking History</div>
              {data.events.map((event, i) => (
                <div key={i} style={s.eventItem}>
                  <div style={s.eventDot} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{event.description}</div>
                    {event.location && <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>{event.location}</div>}
                  </div>
                  <div style={{ fontSize: 11, color: '#aaa', whiteSpace: 'nowrap' }}>
                    {new Date(event.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ textAlign: 'center', marginTop: 20 }}>
              <a href="https://wa.me/919999999999" target="_blank" rel="noopener noreferrer"
                style={{ color: '#00C9A7', fontWeight: 600, textDecoration: 'none', fontSize: 14 }}>
                💬 Need help? Chat with us on WhatsApp
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
