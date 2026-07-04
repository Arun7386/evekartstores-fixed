'use client'
// src/app/admin/staff/page.tsx
import { useState, useEffect, useCallback } from 'react'
import { adminFetch } from '@/lib/utils/admin-auth'

interface StaffMember {
  id: string; name: string; phone: string; email: string; role: string
  isActive: boolean; lastLogin?: string; createdAt: string
}

const ROLES = [
  { value: 'ADMIN', label: 'Admin', desc: 'Full access, all settings' },
  { value: 'MANAGER', label: 'Manager', desc: 'Products, orders, customers, coupons' },
  { value: 'CATALOG_MANAGER', label: 'Catalog Manager', desc: 'Products & categories only' },
  { value: 'SUPPORT_AGENT', label: 'Support Agent', desc: 'Orders, customer queries, returns' },
  { value: 'FINANCE', label: 'Finance', desc: 'GST reports, payouts, settlements only' },
  { value: 'VENDOR_MANAGER', label: 'Vendor Manager', desc: 'Vendor approvals & payouts only' },
]

const ROLE_COLORS: Record<string, { bg: string; color: string }> = {
  SUPER_ADMIN: { bg: '#6C47FF', color: '#fff' },
  ADMIN: { bg: '#6C47FF18', color: '#6C47FF' },
  MANAGER: { bg: '#2E86DE18', color: '#1A5FA8' },
  CATALOG_MANAGER: { bg: '#00C9A718', color: '#007A65' },
  SUPPORT_AGENT: { bg: '#FFB80018', color: '#8A6A00' },
  FINANCE: { bg: '#FF5A4E18', color: '#C0392B' },
  VENDOR_MANAGER: { bg: '#f0efeb', color: '#666' },
}

export default function AdminStaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState({ name: '', phone: '', email: '', role: 'SUPPORT_AGENT' })
  const [saving, setSaving] = useState(false)

  const fetchStaff = useCallback(async () => {
    setLoading(true)
    try {
      const res = await adminFetch('/api/staff')
      const data = await res.json()
      setStaff(data.staff ?? [])
    } catch { setStaff([]) }
    setLoading(false)
  }, [])

  useEffect(() => { fetchStaff() }, [fetchStaff])

  async function inviteStaff() {
    setSaving(true)
    await adminFetch('/api/staff', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })
    setSaving(false); setShowModal(false); setForm({ name: '', phone: '', email: '', role: 'SUPPORT_AGENT' })
    fetchStaff()
  }

  async function toggleActive(id: string, current: boolean) {
    await adminFetch(`/api/staff/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !current }),
    })
    fetchStaff()
  }

  async function removeStaff(id: string) {
    if (!confirm('Remove this staff member? They will lose all admin access immediately.')) return
    await adminFetch(`/api/staff/${id}`, { method: 'DELETE' })
    fetchStaff()
  }

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 24, fontFamily: 'system-ui, sans-serif', minHeight: '100vh', color: '#1a1a1a' },
    h1: { fontSize: 22, fontWeight: 700, letterSpacing: -0.5 },
    btn: { padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600 },
    table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb', fontSize: 13 },
    th: { padding: '10px 14px', textAlign: 'left' as const, fontWeight: 600, fontSize: 11, color: '#888', borderBottom: '1px solid #e0dfdb', background: '#f9f9f7' },
    td: { padding: '12px 14px', borderBottom: '1px solid #f0efeb', verticalAlign: 'middle' as const },
    badge: { fontSize: 10, padding: '3px 9px', borderRadius: 10, fontWeight: 600, display: 'inline-block' },
    overlay: { position: 'fixed' as const, inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
    modal: { background: '#fff', borderRadius: 16, width: '100%', maxWidth: 480, overflow: 'hidden' },
    modalHead: { padding: '18px 22px', borderBottom: '1px solid #e0dfdb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    modalBody: { padding: 22 },
    input: { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1.5px solid #e0dfdb', fontSize: 13, fontFamily: 'inherit', marginBottom: 14 },
    label: { fontSize: 12, fontWeight: 600, color: '#666', marginBottom: 5, display: 'block' },
    roleOption: { border: '1.5px solid #e0dfdb', borderRadius: 8, padding: '10px 12px', cursor: 'pointer', marginBottom: 8, transition: 'all .15s' },
    modalFoot: { padding: '14px 22px', borderTop: '1px solid #e0dfdb', display: 'flex', justifyContent: 'flex-end', gap: 10 },
  }

  return (
    <div style={s.page}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={s.h1}>Staff Accounts</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{staff.length} team members with admin access</div>
        </div>
        <button onClick={() => setShowModal(true)} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '9px 18px', fontSize: 13 }}>
          + Invite Staff Member
        </button>
      </div>

      {/* Role legend */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 20 }}>
        {ROLES.map(role => (
          <div key={role.value} style={{ background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, padding: '12px 14px' }}>
            <span style={{ ...s.badge, ...(ROLE_COLORS[role.value] ?? {}) }}>{role.label}</span>
            <div style={{ fontSize: 11, color: '#888', marginTop: 6 }}>{role.desc}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>Loading staff accounts...</div>
      ) : staff.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '60px 24px', background: '#fff', borderRadius: 12, border: '1px solid #e0dfdb' }}>
          <div style={{ fontSize: 48, marginBottom: 14 }}>👥</div>
          <div style={{ fontWeight: 700, marginBottom: 8 }}>No staff accounts yet</div>
          <div style={{ fontSize: 13, color: '#888', marginBottom: 20 }}>Invite team members to help manage your store</div>
          <button onClick={() => setShowModal(true)} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '10px 22px', fontSize: 13 }}>
            Invite First Staff Member
          </button>
        </div>
      ) : (
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>Name</th>
              <th style={s.th}>Contact</th>
              <th style={s.th}>Role</th>
              <th style={s.th}>Last Login</th>
              <th style={s.th}>Status</th>
              <th style={s.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map(member => (
              <tr key={member.id}>
                <td style={{ ...s.td, fontWeight: 600 }}>{member.name}</td>
                <td style={s.td}>
                  <div style={{ fontSize: 12 }}>{member.phone}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>{member.email}</div>
                </td>
                <td style={s.td}>
                  <span style={{ ...s.badge, ...(ROLE_COLORS[member.role] ?? {}) }}>
                    {ROLES.find(r => r.value === member.role)?.label ?? member.role}
                  </span>
                </td>
                <td style={{ ...s.td, fontSize: 12, color: '#888' }}>
                  {member.lastLogin ? new Date(member.lastLogin).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Never logged in'}
                </td>
                <td style={s.td}>
                  <span style={{ ...s.badge, background: member.isActive ? '#00C9A718' : '#f0efeb', color: member.isActive ? '#007A65' : '#888' }}>
                    {member.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td style={s.td}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => toggleActive(member.id, member.isActive)} style={{ ...s.btn, background: '#f0efeb', color: '#444' }}>
                      {member.isActive ? 'Disable' : 'Enable'}
                    </button>
                    <button onClick={() => removeStaff(member.id)} style={{ ...s.btn, background: '#FF5A4E18', color: '#C0392B' }}>Remove</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Invite modal */}
      {showModal && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.modalHead}>
              <span style={{ fontWeight: 700, fontSize: 16 }}>Invite Staff Member</span>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>×</button>
            </div>
            <div style={s.modalBody}>
              <label style={s.label}>Full Name *</label>
              <input style={s.input} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Priya Sharma" />
              <label style={s.label}>Phone Number *</label>
              <input style={s.input} type="tel" maxLength={10} value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value.replace(/\D/g, '') }))} placeholder="9876543210" />
              <label style={s.label}>Email Address *</label>
              <input style={s.input} type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} placeholder="priya@evekartstores.com" />
              <label style={s.label}>Role & Permissions</label>
              {ROLES.map(role => (
                <div key={role.value} onClick={() => setForm(f => ({ ...f, role: role.value }))}
                  style={{ ...s.roleOption, borderColor: form.role === role.value ? '#6C47FF' : '#e0dfdb', background: form.role === role.value ? 'rgba(108,71,255,.04)' : '#fff' }}>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{role.label}</div>
                  <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{role.desc}</div>
                </div>
              ))}
            </div>
            <div style={s.modalFoot}>
              <button onClick={() => setShowModal(false)} style={{ ...s.btn, background: '#f0efeb', color: '#444', padding: '8px 16px' }}>Cancel</button>
              <button onClick={inviteStaff} disabled={saving || !form.name || !form.phone || !form.email}
                style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '8px 16px', opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Sending Invite...' : '📧 Send Invite'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
