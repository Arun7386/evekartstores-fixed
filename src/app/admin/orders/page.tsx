// src/app/admin/orders/page.tsx
'use client'
import { useState, useEffect, useCallback } from 'react'
import { adminFetch } from '@/lib/utils/admin-auth'

interface Order {
  id: string
  orderNumber: string
  createdAt: string
  user: { name: string; phone: string; email: string }
  grandTotal: number
  paymentMethod: string
  paymentStatus: string
  fulfillmentStatus: string
  awbCode?: string
  courier?: string
  items: Array<{ title: string; quantity: number; unitPrice: number; image: string }>
  address: { city: string; state: string; pincode: string }
}

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  UNFULFILLED: { bg: '#FFB80018', color: '#8A6A00' },
  PROCESSING:  { bg: '#2E86DE18', color: '#1A5FA8' },
  SHIPPED:     { bg: '#6C47FF18', color: '#5030CC' },
  OUT_FOR_DELIVERY: { bg: '#00C9A718', color: '#007A65' },
  DELIVERED:   { bg: '#00C9A730', color: '#005A45' },
  CANCELLED:   { bg: '#FF5A4E18', color: '#C0392B' },
  RETURNED:    { bg: '#f0efeb', color: '#666' },
}

const PAY_COLORS: Record<string, { bg: string; color: string }> = {
  PENDING:  { bg: '#FFB80018', color: '#8A6A00' },
  PAID:     { bg: '#00C9A718', color: '#007A65' },
  FAILED:   { bg: '#FF5A4E18', color: '#C0392B' },
  REFUNDED: { bg: '#f0efeb', color: '#666' },
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState<Order | null>(null)
  const [actionLoading, setActionLoading] = useState(false)

  const fetchOrders = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({
      page: String(page), limit: '20',
      ...(search && { q: search }),
      ...(statusFilter && { status: statusFilter }),
    })
    const res = await adminFetch(`/api/orders?${params}`)
    const data = await res.json()
    setOrders(data.orders ?? [])
    setTotal(data.pagination?.total ?? 0)
    setLoading(false)
  }, [page, search, statusFilter])

  useEffect(() => { fetchOrders() }, [fetchOrders])

  async function shipOrder(id: string) {
    setActionLoading(true)
    const res = await adminFetch(`/api/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'ship' }),
    })
    const data = await res.json()
    setActionLoading(false)
    if (data.success) { fetchOrders(); setSelected(null) }
    else alert(data.error ?? 'Failed to ship')
  }

  async function updateStatus(id: string, status: string) {
    setActionLoading(true)
    await adminFetch(`/api/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'update_status', data: { status } }),
    })
    setActionLoading(false)
    fetchOrders()
    setSelected(null)
  }

  async function cancelOrder(id: string) {
    if (!confirm('Cancel this order and auto-refund?')) return
    setActionLoading(true)
    await adminFetch(`/api/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'cancel', data: { reason: 'Cancelled by admin' } }),
    })
    setActionLoading(false)
    fetchOrders()
    setSelected(null)
  }

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 24, fontFamily: 'system-ui, sans-serif', minHeight: '100vh', color: '#1a1a1a' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 },
    h1: { fontSize: 22, fontWeight: 700, letterSpacing: -0.5 },
    filters: { display: 'flex', gap: 8, flexWrap: 'wrap' },
    input: { padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', fontSize: 13, fontFamily: 'inherit' },
    select: { padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', fontSize: 13, fontFamily: 'inherit', background: '#fff' },
    table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb', fontSize: 13 },
    th: { padding: '10px 14px', textAlign: 'left' as const, fontWeight: 600, fontSize: 11, color: '#888', borderBottom: '1px solid #e0dfdb', background: '#f9f9f7' },
    td: { padding: '12px 14px', borderBottom: '1px solid #f0efeb', verticalAlign: 'middle' as const },
    badge: { fontSize: 10, padding: '3px 8px', borderRadius: 10, fontWeight: 600, display: 'inline-block' },
    btn: { padding: '6px 12px', borderRadius: 7, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600 },
    overlay: { position: 'fixed' as const, inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' },
    drawer: { background: '#fff', width: 440, height: '100vh', overflowY: 'auto' as const, boxShadow: '-4px 0 32px rgba(0,0,0,.12)' },
    drawerHead: { padding: '20px 24px', borderBottom: '1px solid #e0dfdb', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky' as const, top: 0, background: '#fff', zIndex: 1 },
    drawerBody: { padding: 24 },
    row: { display: 'flex', justifyContent: 'space-between', padding: '7px 0', fontSize: 13, borderBottom: '1px solid #f0efeb' },
    sectionTitle: { fontSize: 11, fontWeight: 700, color: '#888', letterSpacing: 0.5, textTransform: 'uppercase' as const, margin: '20px 0 10px' },
  }

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>Orders</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{total} total orders</div>
        </div>
        <div style={s.filters}>
          <input style={{ ...s.input, width: 240 }} placeholder="Search order #, name, phone, AWB..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }} />
          <select style={s.select} value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1) }}>
            <option value="">All Statuses</option>
            <option value="UNFULFILLED">Unfulfilled</option>
            <option value="PROCESSING">Processing</option>
            <option value="SHIPPED">Shipped</option>
            <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
            <option value="RETURNED">Returned</option>
          </select>
          <button style={{ ...s.btn, background: '#00C9A718', color: '#007A65', padding: '8px 14px' }}>
            📊 Export CSV
          </button>
          <button style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF', padding: '8px 14px' }}>
            🖨 Print Labels
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Unfulfilled', val: orders.filter(o => o.fulfillmentStatus === 'UNFULFILLED').length, color: '#FFB800' },
          { label: 'Processing', val: orders.filter(o => o.fulfillmentStatus === 'PROCESSING').length, color: '#2E86DE' },
          { label: 'Shipped', val: orders.filter(o => o.fulfillmentStatus === 'SHIPPED').length, color: '#6C47FF' },
          { label: 'Delivered', val: orders.filter(o => o.fulfillmentStatus === 'DELIVERED').length, color: '#00C9A7' },
          { label: 'Cancelled', val: orders.filter(o => o.fulfillmentStatus === 'CANCELLED').length, color: '#FF5A4E' },
        ].map(stat => (
          <div key={stat.label} style={{ background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, padding: '12px 16px', textAlign: 'center' }}>
            <div style={{ fontSize: 22, fontWeight: 700, color: stat.color }}>{stat.val}</div>
            <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{stat.label}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>Loading orders...</div>
      ) : (
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>Order</th>
              <th style={s.th}>Customer</th>
              <th style={s.th}>Items</th>
              <th style={s.th}>Amount</th>
              <th style={s.th}>Payment</th>
              <th style={s.th}>Fulfillment</th>
              <th style={s.th}>AWB</th>
              <th style={s.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map(order => (
              <tr key={order.id}>
                <td style={s.td}>
                  <div style={{ fontWeight: 600, color: '#6C47FF' }}>#{order.orderNumber}</div>
                  <div style={{ fontSize: 11, color: '#aaa', marginTop: 2 }}>
                    {new Date(order.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                  </div>
                </td>
                <td style={s.td}>
                  <div style={{ fontWeight: 500 }}>{order.user?.name}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>{order.user?.phone}</div>
                  <div style={{ fontSize: 11, color: '#aaa' }}>{order.address?.city}, {order.address?.state}</div>
                </td>
                <td style={s.td}>
                  <div style={{ display: 'flex', gap: 4 }}>
                    {order.items?.slice(0, 3).map((item, i) => (
                      <img key={i} src={item.image} alt="" width={32} height={32}
                        style={{ borderRadius: 5, objectFit: 'cover', border: '1px solid #e0dfdb' }} />
                    ))}
                    {(order.items?.length ?? 0) > 3 && (
                      <div style={{ width: 32, height: 32, background: '#f0efeb', borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: '#666' }}>
                        +{order.items.length - 3}
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>{order.items?.length} item{order.items?.length !== 1 ? 's' : ''}</div>
                </td>
                <td style={s.td}>
                  <div style={{ fontWeight: 700 }}>₹{Number(order.grandTotal).toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>{order.paymentMethod}</div>
                </td>
                <td style={s.td}>
                  <span style={{ ...s.badge, ...(PAY_COLORS[order.paymentStatus] ?? { bg: '#f0efeb', color: '#666' }) }}>
                    {order.paymentStatus}
                  </span>
                </td>
                <td style={s.td}>
                  <span style={{ ...s.badge, ...(STATUS_COLORS[order.fulfillmentStatus] ?? { bg: '#f0efeb', color: '#666' }) }}>
                    {order.fulfillmentStatus?.replace(/_/g, ' ')}
                  </span>
                </td>
                <td style={s.td}>
                  {order.awbCode ? (
                    <div>
                      <div style={{ fontSize: 12, fontFamily: 'monospace', color: '#6C47FF' }}>{order.awbCode}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>{order.courier}</div>
                    </div>
                  ) : (
                    <span style={{ color: '#ccc', fontSize: 12 }}>Not shipped</span>
                  )}
                </td>
                <td style={s.td}>
                  <button onClick={() => setSelected(order)}
                    style={{ ...s.btn, background: '#6C47FF', color: '#fff' }}>
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Pagination */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
        {page > 1 && <button onClick={() => setPage(p => p - 1)} style={{ ...s.btn, background: '#fff', border: '1px solid #ddd', padding: '7px 14px' }}>← Prev</button>}
        <span style={{ padding: '7px 14px', fontSize: 13, color: '#888' }}>Page {page} of {Math.ceil(total / 20)}</span>
        {page < Math.ceil(total / 20) && <button onClick={() => setPage(p => p + 1)} style={{ ...s.btn, background: '#fff', border: '1px solid #ddd', padding: '7px 14px' }}>Next →</button>}
      </div>

      {/* Order Detail Drawer */}
      {selected && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setSelected(null)}>
          <div style={s.drawer}>
            <div style={s.drawerHead}>
              <div>
                <div style={{ fontSize: 15, fontWeight: 700 }}>#{selected.orderNumber}</div>
                <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>
                  {new Date(selected.createdAt).toLocaleString('en-IN')}
                </div>
              </div>
              <button onClick={() => setSelected(null)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>×</button>
            </div>
            <div style={s.drawerBody}>
              {/* Customer */}
              <div style={s.sectionTitle}>Customer</div>
              <div style={{ background: '#f9f9f7', borderRadius: 8, padding: 12, fontSize: 13 }}>
                <div style={{ fontWeight: 600 }}>{selected.user?.name}</div>
                <div style={{ color: '#888', marginTop: 2 }}>{selected.user?.phone}</div>
                <div style={{ color: '#888' }}>{selected.user?.email}</div>
              </div>

              {/* Items */}
              <div style={s.sectionTitle}>Items</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {selected.items?.map((item, i) => (
                  <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'center', background: '#f9f9f7', borderRadius: 8, padding: 10 }}>
                    <img src={item.image} alt="" width={44} height={44} style={{ borderRadius: 6, objectFit: 'cover' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 500 }}>{item.title}</div>
                      <div style={{ fontSize: 11, color: '#888' }}>Qty: {item.quantity} × ₹{Number(item.unitPrice).toLocaleString('en-IN')}</div>
                    </div>
                    <div style={{ fontWeight: 600, fontSize: 13 }}>₹{(item.quantity * Number(item.unitPrice)).toLocaleString('en-IN')}</div>
                  </div>
                ))}
              </div>

              {/* Status */}
              <div style={s.sectionTitle}>Status</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ ...s.badge, fontSize: 12, padding: '4px 10px', ...(STATUS_COLORS[selected.fulfillmentStatus] ?? {}) }}>
                  {selected.fulfillmentStatus?.replace(/_/g, ' ')}
                </span>
                <span style={{ ...s.badge, fontSize: 12, padding: '4px 10px', ...(PAY_COLORS[selected.paymentStatus] ?? {}) }}>
                  {selected.paymentStatus}
                </span>
              </div>

              {/* AWB */}
              {selected.awbCode && (
                <>
                  <div style={s.sectionTitle}>Shipping</div>
                  <div style={{ background: '#f9f9f7', borderRadius: 8, padding: 12 }}>
                    <div style={s.row}><span style={{ color: '#888' }}>Courier</span><span style={{ fontWeight: 600 }}>{selected.courier}</span></div>
                    <div style={s.row}><span style={{ color: '#888' }}>AWB</span><span style={{ fontFamily: 'monospace', color: '#6C47FF' }}>{selected.awbCode}</span></div>
                  </div>
                </>
              )}

              {/* Actions */}
              <div style={s.sectionTitle}>Actions</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {!selected.awbCode && selected.paymentStatus === 'PAID' && (
                  <button onClick={() => shipOrder(selected.id)} disabled={actionLoading}
                    style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '10px 16px', fontSize: 13, opacity: actionLoading ? 0.7 : 1 }}>
                    🚚 Push to Shiprocket & Assign AWB
                  </button>
                )}
                {selected.fulfillmentStatus === 'SHIPPED' && (
                  <button onClick={() => updateStatus(selected.id, 'OUT_FOR_DELIVERY')} disabled={actionLoading}
                    style={{ ...s.btn, background: '#2E86DE', color: '#fff', padding: '10px 16px', fontSize: 13 }}>
                    📦 Mark Out for Delivery
                  </button>
                )}
                {selected.fulfillmentStatus === 'OUT_FOR_DELIVERY' && (
                  <button onClick={() => updateStatus(selected.id, 'DELIVERED')} disabled={actionLoading}
                    style={{ ...s.btn, background: '#00C9A7', color: '#fff', padding: '10px 16px', fontSize: 13 }}>
                    ✅ Mark Delivered
                  </button>
                )}
                <button onClick={() => window.open(`/api/orders/${selected.id}/invoice`, '_blank')}
                  style={{ ...s.btn, background: '#f0efeb', color: '#444', padding: '10px 16px', fontSize: 13 }}>
                  🧾 Download GST Invoice
                </button>
                {!['DELIVERED', 'CANCELLED', 'RETURNED'].includes(selected.fulfillmentStatus) && (
                  <button onClick={() => cancelOrder(selected.id)} disabled={actionLoading}
                    style={{ ...s.btn, background: '#FF5A4E18', color: '#C0392B', padding: '10px 16px', fontSize: 13 }}>
                    ✕ Cancel Order & Refund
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
