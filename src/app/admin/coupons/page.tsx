'use client'
// src/app/admin/coupons/page.tsx
import { useState, useEffect, useCallback } from 'react'
import { adminFetch } from '@/lib/utils/admin-auth'

interface Coupon {
  id: string; code: string; type: string; value: number; minCartValue?: number
  maxDiscount?: number; totalUses: number; maxUses?: number; perUserLimit: number
  validFrom: string; validTill?: string; isActive: boolean; description?: string
}

const EMPTY_FORM = {
  code: '', type: 'PERCENT', value: '', minCartValue: '', maxDiscount: '',
  maxUses: '', perUserLimit: '1', validFrom: new Date().toISOString().slice(0,10),
  validTill: '', description: '', isActive: true,
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)
  const [editId, setEditId] = useState<string | null>(null)

  const fetchCoupons = useCallback(async () => {
    const res = await adminFetch('/api/coupons')
    const data = await res.json()
    setCoupons(data.coupons ?? [])
  }, [])

  useEffect(() => { fetchCoupons() }, [fetchCoupons])

  function openAdd() { setEditId(null); setForm({ ...EMPTY_FORM }); setShowModal(true) }

  async function save() {
    setSaving(true)
    const payload = {
      ...form, value: parseFloat(form.value),
      minCartValue: form.minCartValue ? parseFloat(form.minCartValue) : undefined,
      maxDiscount: form.maxDiscount ? parseFloat(form.maxDiscount) : undefined,
      maxUses: form.maxUses ? parseInt(form.maxUses) : undefined,
      perUserLimit: parseInt(form.perUserLimit),
    }
    const url = editId ? `/api/coupons/${editId}` : '/api/coupons'
    const method = editId ? 'PATCH' : 'POST'
    await adminFetch(url, { method, body: JSON.stringify(payload) })
    setSaving(false); setShowModal(false); fetchCoupons()
  }

  async function toggleActive(id: string, current: boolean) {
    await adminFetch(`/api/coupons/${id}`, { method: 'PATCH', body: JSON.stringify({ isActive: !current }) })
    fetchCoupons()
  }

  function generateCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    let code = 'EK'
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)]
    setForm(f => ({ ...f, code }))
  }

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 24, fontFamily: 'system-ui, sans-serif', minHeight: '100vh', color: '#1a1a1a' },
    btn: { padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600 },
    table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb', fontSize: 13 },
    th: { padding: '10px 14px', textAlign: 'left' as const, fontWeight: 600, fontSize: 11, color: '#888', borderBottom: '1px solid #e0dfdb', background: '#f9f9f7' },
    td: { padding: '12px 14px', borderBottom: '1px solid #f0efeb', verticalAlign: 'middle' as const },
    overlay: { position: 'fixed' as const, inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
    modal: { background: '#fff', borderRadius: 16, width: '100%', maxWidth: 580, maxHeight: '90vh', overflowY: 'auto' as const },
    modalHead: { padding: '18px 22px', borderBottom: '1px solid #e0dfdb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    modalBody: { padding: 22, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
    label: { fontSize: 11, fontWeight: 600, color: '#666', marginBottom: 5, display: 'block' },
    input: { width: '100%', padding: '9px 12px', borderRadius: 8, border: '1.5px solid #e0dfdb', fontSize: 13, fontFamily: 'inherit' },
    fullCol: { gridColumn: '1 / -1' as const },
    modalFoot: { padding: '14px 22px', borderTop: '1px solid #e0dfdb', display: 'flex', justifyContent: 'flex-end', gap: 10 },
    badge: { fontSize: 10, padding: '3px 8px', borderRadius: 10, fontWeight: 600, display: 'inline-block' },
  }

  const TYPE_LABELS: Record<string, string> = { PERCENT: '% Off', FLAT: '₹ Off', FREE_SHIPPING: 'Free Ship', BOGO: 'BOGO', COMBO: 'Combo' }

  return (
    <div style={s.page}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, letterSpacing: -0.5 }}>Coupons & Discounts</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{coupons.length} coupons</div>
        </div>
        <button onClick={openAdd} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '9px 18px', fontSize: 13 }}>
          + Create Coupon
        </button>
      </div>

      {coupons.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 12, border: '1px solid #e0dfdb' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎟</div>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>No coupons yet</div>
          <div style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>Create coupons to attract more customers</div>
          <button onClick={openAdd} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '10px 20px', fontSize: 13 }}>Create First Coupon</button>
        </div>
      ) : (
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>Code</th>
              <th style={s.th}>Type</th>
              <th style={s.th}>Value</th>
              <th style={s.th}>Min Order</th>
              <th style={s.th}>Uses</th>
              <th style={s.th}>Valid Till</th>
              <th style={s.th}>Status</th>
              <th style={s.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {coupons.map(coupon => (
              <tr key={coupon.id}>
                <td style={s.td}>
                  <div style={{ fontWeight: 700, fontFamily: 'monospace', fontSize: 14, color: '#6C47FF', letterSpacing: 1 }}>{coupon.code}</div>
                  {coupon.description && <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{coupon.description}</div>}
                </td>
                <td style={s.td}>
                  <span style={{ ...s.badge, background: '#6C47FF18', color: '#6C47FF' }}>{TYPE_LABELS[coupon.type] ?? coupon.type}</span>
                </td>
                <td style={{ ...s.td, fontWeight: 700 }}>
                  {coupon.type === 'PERCENT' ? `${coupon.value}%` : coupon.type === 'FLAT' ? `₹${coupon.value}` : '—'}
                  {coupon.maxDiscount && <div style={{ fontSize: 11, color: '#888' }}>max ₹{coupon.maxDiscount}</div>}
                </td>
                <td style={s.td}>{coupon.minCartValue ? `₹${coupon.minCartValue}` : '—'}</td>
                <td style={s.td}>
                  <div style={{ fontSize: 13 }}>{coupon.totalUses}{coupon.maxUses ? `/${coupon.maxUses}` : ''}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>{coupon.perUserLimit}x per user</div>
                </td>
                <td style={s.td}>
                  {coupon.validTill
                    ? <div>
                        <div style={{ fontSize: 13 }}>{new Date(coupon.validTill).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                        {new Date(coupon.validTill) < new Date() && <span style={{ ...s.badge, background: '#FF5A4E18', color: '#C0392B' }}>Expired</span>}
                      </div>
                    : <span style={{ color: '#888', fontSize: 12 }}>No expiry</span>}
                </td>
                <td style={s.td}>
                  <span style={{ ...s.badge, padding: '4px 10px', background: coupon.isActive ? '#00C9A718' : '#f0efeb', color: coupon.isActive ? '#007A65' : '#888' }}>
                    {coupon.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td style={s.td}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      onClick={() => { setEditId(coupon.id); setForm({ code: coupon.code, type: coupon.type, value: String(coupon.value), minCartValue: String(coupon.minCartValue ?? ''), maxDiscount: String(coupon.maxDiscount ?? ''), maxUses: String(coupon.maxUses ?? ''), perUserLimit: String(coupon.perUserLimit), validFrom: coupon.validFrom.slice(0,10), validTill: coupon.validTill?.slice(0,10) ?? '', description: coupon.description ?? '', isActive: coupon.isActive }); setShowModal(true) }}
                      style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF' }}>
                      Edit
                    </button>
                    <button onClick={() => toggleActive(coupon.id, coupon.isActive)}
                      style={{ ...s.btn, background: '#f0efeb', color: '#444' }}>
                      {coupon.isActive ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {showModal && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.modalHead}>
              <span style={{ fontWeight: 700, fontSize: 16 }}>{editId ? 'Edit Coupon' : 'Create Coupon'}</span>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>×</button>
            </div>
            <div style={s.modalBody}>
              <div>
                <label style={s.label}>Coupon Code *</label>
                <div style={{ display: 'flex', gap: 6 }}>
                  <input style={{ ...s.input, fontFamily: 'monospace', textTransform: 'uppercase', fontWeight: 700, letterSpacing: 1 }}
                    value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="SAVE20" />
                  <button onClick={generateCode} style={{ ...s.btn, background: '#f0efeb', color: '#444', padding: '9px 12px', whiteSpace: 'nowrap' }}>Auto</button>
                </div>
              </div>
              <div>
                <label style={s.label}>Type *</label>
                <select style={s.input} value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                  <option value="PERCENT">Percentage Off</option>
                  <option value="FLAT">Flat ₹ Off</option>
                  <option value="FREE_SHIPPING">Free Shipping</option>
                  <option value="BOGO">Buy 1 Get 1</option>
                </select>
              </div>
              <div>
                <label style={s.label}>Value {form.type === 'PERCENT' ? '(%)' : form.type === 'FLAT' ? '(₹)' : ''}</label>
                <input style={s.input} type="number" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))} placeholder={form.type === 'PERCENT' ? '20' : '100'} />
              </div>
              <div>
                <label style={s.label}>Max Discount (₹) {form.type !== 'PERCENT' ? '(optional)' : ''}</label>
                <input style={s.input} type="number" value={form.maxDiscount} onChange={e => setForm(f => ({ ...f, maxDiscount: e.target.value }))} placeholder="500" />
              </div>
              <div>
                <label style={s.label}>Min Cart Value (₹)</label>
                <input style={s.input} type="number" value={form.minCartValue} onChange={e => setForm(f => ({ ...f, minCartValue: e.target.value }))} placeholder="499" />
              </div>
              <div>
                <label style={s.label}>Per User Limit</label>
                <input style={s.input} type="number" value={form.perUserLimit} onChange={e => setForm(f => ({ ...f, perUserLimit: e.target.value }))} />
              </div>
              <div>
                <label style={s.label}>Total Max Uses</label>
                <input style={s.input} type="number" value={form.maxUses} onChange={e => setForm(f => ({ ...f, maxUses: e.target.value }))} placeholder="Unlimited" />
              </div>
              <div>
                <label style={s.label}>Valid Till</label>
                <input style={s.input} type="date" value={form.validTill} onChange={e => setForm(f => ({ ...f, validTill: e.target.value }))} />
              </div>
              <div style={s.fullCol}>
                <label style={s.label}>Description (shown to customer)</label>
                <input style={s.input} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Get 20% off on orders above ₹499!" />
              </div>
              <div style={{ ...s.fullCol, display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} />
                <label style={{ fontSize: 13, cursor: 'pointer' }}>Active (coupon is usable immediately)</label>
              </div>
            </div>
            <div style={s.modalFoot}>
              <button onClick={() => setShowModal(false)} style={{ ...s.btn, background: '#f0efeb', color: '#444', padding: '9px 18px' }}>Cancel</button>
              <button onClick={save} disabled={saving} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '9px 18px', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Saving...' : editId ? 'Save Changes' : 'Create Coupon'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
