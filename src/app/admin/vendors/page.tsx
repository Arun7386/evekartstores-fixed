'use client'
// src/app/admin/vendors/page.tsx
import { useState, useEffect, useCallback } from 'react'
import { adminFetch } from '@/lib/utils/admin-auth'

interface Vendor {
  id: string; businessName: string; gstNumber: string
  status: 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED'
  commissionPct: number; totalEarnings: number; pendingPayout: number
  avgRating: number; totalOrders: number; createdAt: string
  user: { name: string; phone: string; email: string }
}

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  PENDING: { bg: '#FFB80018', color: '#8A6A00' },
  APPROVED: { bg: '#00C9A718', color: '#007A65' },
  SUSPENDED: { bg: '#FF5A4E18', color: '#C0392B' },
  REJECTED: { bg: '#f0efeb', color: '#666' },
}

export default function AdminVendorsPage() {
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [filter, setFilter] = useState<'all' | 'PENDING' | 'APPROVED' | 'SUSPENDED'>('all')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Vendor | null>(null)
  const [commissionEdit, setCommissionEdit] = useState('')

  const fetchVendors = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminFetch('/api/vendors')
      const data = await res.json()
      setVendors(data.vendors ?? [])
    } catch { setVendors([]) }
    setLoading(false)
  }, [])

  useEffect(() => { fetchVendors() }, [fetchVendors])

  const filtered = filter === 'all' ? vendors : vendors.filter(v => v.status === filter)

  async function updateStatus(id: string, status: string) {
    await adminFetch(`/api/vendors/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    })
    setSelected(null)
    fetchVendors()
  }

  async function updateCommission(id: string) {
    if (!commissionEdit) return
    await adminFetch(`/api/vendors/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commissionPct: parseFloat(commissionEdit) }),
    })
    setCommissionEdit('')
    fetchVendors()
  }

  async function processPayout(id: string, amount: number) {
    if (!confirm(`Process payout of ₹${amount.toLocaleString('en-IN')} to this vendor?`)) return
    await adminFetch(`/api/vendors/${id}/payout`, { method: 'POST' })
    fetchVendors()
  }

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 24, fontFamily: 'system-ui, sans-serif', minHeight: '100vh', color: '#1a1a1a' },
    h1: { fontSize: 22, fontWeight: 700, letterSpacing: -0.5 },
    metric: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, padding: '14px 18px', textAlign: 'center' },
    metricVal: { fontSize: 22, fontWeight: 700 },
    filterBtn: { padding: '7px 16px', borderRadius: 20, border: '1px solid #ddd', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' },
    table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb', fontSize: 13 },
    th: { padding: '10px 14px', textAlign: 'left' as const, fontWeight: 600, fontSize: 11, color: '#888', borderBottom: '1px solid #e0dfdb', background: '#f9f9f7' },
    td: { padding: '12px 14px', borderBottom: '1px solid #f0efeb', verticalAlign: 'middle' as const },
    badge: { fontSize: 10, padding: '3px 9px', borderRadius: 10, fontWeight: 600, display: 'inline-block' },
    btn: { padding: '6px 12px', borderRadius: 7, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600 },
    overlay: { position: 'fixed' as const, inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
    modal: { background: '#fff', borderRadius: 16, width: '100%', maxWidth: 480, overflow: 'hidden' },
    modalHead: { padding: '18px 22px', borderBottom: '1px solid #e0dfdb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    modalBody: { padding: 22 },
    row: { display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: 13, borderBottom: '1px solid #f0efeb' },
  }

  const pendingCount = vendors.filter(v => v.status === 'PENDING').length
  const approvedCount = vendors.filter(v => v.status === 'APPROVED').length
  const totalPendingPayout = vendors.reduce((s, v) => s + Number(v.pendingPayout), 0)

  return (
    <div style={s.page}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={s.h1}>Vendors</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{vendors.length} sellers on EveKart</div>
        </div>
        <button style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF', padding: '9px 18px', fontSize: 13 }}>
          📧 Invite New Vendor
        </button>
      </div>

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 20 }}>
        <div style={{ ...s.metric, borderLeft: '3px solid #FFB800' }}>
          <div style={{ ...s.metricVal, color: '#FFB800' }}>{pendingCount}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>Pending Approval</div>
        </div>
        <div style={{ ...s.metric, borderLeft: '3px solid #00C9A7' }}>
          <div style={{ ...s.metricVal, color: '#00C9A7' }}>{approvedCount}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>Active Vendors</div>
        </div>
        <div style={{ ...s.metric, borderLeft: '3px solid #FF5A4E' }}>
          <div style={{ ...s.metricVal, color: '#FF5A4E' }}>₹{totalPendingPayout.toLocaleString('en-IN')}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>Pending Payouts</div>
        </div>
        <div style={s.metric}>
          <div style={s.metricVal}>{vendors.reduce((s, v) => s + v.totalOrders, 0)}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>Total Vendor Orders</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
        {(['all', 'PENDING', 'APPROVED', 'SUSPENDED'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ ...s.filterBtn, background: filter === f ? '#6C47FF' : '#fff', color: filter === f ? '#fff' : '#444', borderColor: filter === f ? '#6C47FF' : '#ddd' }}>
            {f === 'all' ? 'All' : f.charAt(0) + f.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>Loading vendors...</div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 12, border: '1px solid #e0dfdb' }}>
          <div style={{ fontSize: 48, marginBottom: 14 }}>🤝</div>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>No vendors {filter !== 'all' ? `with status "${filter}"` : 'yet'}</div>
          <div style={{ fontSize: 13, color: '#888' }}>Vendors who sign up to sell on EveKart will appear here</div>
        </div>
      ) : (
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>Business</th>
              <th style={s.th}>Contact</th>
              <th style={s.th}>GSTIN</th>
              <th style={s.th}>Commission</th>
              <th style={s.th}>Earnings</th>
              <th style={s.th}>Rating</th>
              <th style={s.th}>Status</th>
              <th style={s.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(v => (
              <tr key={v.id}>
                <td style={s.td}>
                  <div style={{ fontWeight: 600 }}>{v.businessName}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>{v.totalOrders} orders</div>
                </td>
                <td style={s.td}>
                  <div style={{ fontSize: 12 }}>{v.user?.name}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>{v.user?.phone}</div>
                </td>
                <td style={{ ...s.td, fontFamily: 'monospace', fontSize: 11, color: '#888' }}>{v.gstNumber}</td>
                <td style={s.td}>{v.commissionPct}%</td>
                <td style={s.td}>
                  <div style={{ fontWeight: 700 }}>₹{Number(v.totalEarnings).toLocaleString('en-IN')}</div>
                  {Number(v.pendingPayout) > 0 && <div style={{ fontSize: 11, color: '#FF5A4E' }}>₹{Number(v.pendingPayout).toLocaleString('en-IN')} pending</div>}
                </td>
                <td style={s.td}>
                  {Number(v.avgRating) > 0 ? <span style={{ color: '#FFB800' }}>{'★'.repeat(Math.round(Number(v.avgRating)))}</span> : <span style={{ color: '#ccc', fontSize: 12 }}>No ratings</span>}
                </td>
                <td style={s.td}>
                  <span style={{ ...s.badge, ...(STATUS_COLORS[v.status] ?? {}) }}>{v.status}</span>
                </td>
                <td style={s.td}>
                  <button onClick={() => setSelected(v)} style={{ ...s.btn, background: '#6C47FF', color: '#fff' }}>Manage</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Vendor Detail Modal */}
      {selected && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div style={s.modal}>
            <div style={s.modalHead}>
              <span style={{ fontWeight: 700, fontSize: 16 }}>{selected.businessName}</span>
              <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>×</button>
            </div>
            <div style={s.modalBody}>
              <div style={s.row}><span style={{ color: '#888' }}>Owner</span><span style={{ fontWeight: 600 }}>{selected.user?.name}</span></div>
              <div style={s.row}><span style={{ color: '#888' }}>Phone</span><span>{selected.user?.phone}</span></div>
              <div style={s.row}><span style={{ color: '#888' }}>GSTIN</span><span style={{ fontFamily: 'monospace' }}>{selected.gstNumber}</span></div>
              <div style={s.row}><span style={{ color: '#888' }}>Total Orders</span><span>{selected.totalOrders}</span></div>
              <div style={s.row}><span style={{ color: '#888' }}>Total Earnings</span><span style={{ fontWeight: 700 }}>₹{Number(selected.totalEarnings).toLocaleString('en-IN')}</span></div>
              <div style={s.row}><span style={{ color: '#888' }}>Pending Payout</span><span style={{ fontWeight: 700, color: '#FF5A4E' }}>₹{Number(selected.pendingPayout).toLocaleString('en-IN')}</span></div>

              {/* Commission editor */}
              <div style={{ marginTop: 16, marginBottom: 16 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: '#666', display: 'block', marginBottom: 6 }}>Commission Rate (%)</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input type="number" defaultValue={selected.commissionPct} onChange={e => setCommissionEdit(e.target.value)}
                    style={{ flex: 1, padding: '8px 12px', borderRadius: 8, border: '1.5px solid #e0dfdb', fontSize: 13, fontFamily: 'inherit' }} />
                  <button onClick={() => updateCommission(selected.id)} style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF', padding: '8px 16px' }}>Update</button>
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                {selected.status === 'PENDING' && (
                  <button onClick={() => updateStatus(selected.id, 'APPROVED')} style={{ ...s.btn, background: '#00C9A7', color: '#fff', padding: '10px 16px', fontSize: 13 }}>
                    ✅ Approve Vendor
                  </button>
                )}
                {selected.status === 'APPROVED' && Number(selected.pendingPayout) > 0 && (
                  <button onClick={() => processPayout(selected.id, Number(selected.pendingPayout))} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '10px 16px', fontSize: 13 }}>
                    💸 Process Payout (₹{Number(selected.pendingPayout).toLocaleString('en-IN')})
                  </button>
                )}
                {selected.status === 'APPROVED' && (
                  <button onClick={() => updateStatus(selected.id, 'SUSPENDED')} style={{ ...s.btn, background: '#FF5A4E18', color: '#C0392B', padding: '10px 16px', fontSize: 13 }}>
                    ⏸ Suspend Vendor
                  </button>
                )}
                {selected.status === 'SUSPENDED' && (
                  <button onClick={() => updateStatus(selected.id, 'APPROVED')} style={{ ...s.btn, background: '#00C9A7', color: '#fff', padding: '10px 16px', fontSize: 13 }}>
                    ▶ Reactivate Vendor
                  </button>
                )}
                {selected.status === 'PENDING' && (
                  <button onClick={() => updateStatus(selected.id, 'REJECTED')} style={{ ...s.btn, background: '#f0efeb', color: '#444', padding: '10px 16px', fontSize: 13 }}>
                    ✕ Reject Application
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
