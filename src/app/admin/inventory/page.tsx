'use client'
// src/app/admin/inventory/page.tsx
import { useState, useEffect, useCallback } from 'react'
import { adminFetch } from '@/lib/utils/admin-auth'

interface InventoryItem {
  id: string; title: string; sku: string; stock: number
  lowStockThreshold: number; price: number; images: string[]
  category: { name: string }; salesCount: number
}

export default function AdminInventoryPage() {
  const [items, setItems] = useState<InventoryItem[]>([])
  const [filter, setFilter] = useState<'all' | 'low' | 'out'>('all')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [editing, setEditing] = useState<{ id: string; stock: number } | null>(null)
  const [saving, setSaving] = useState(false)

  const fetchInventory = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/products?limit=100${search ? `&q=${search}` : ''}`)
    const data = await res.json()
    setItems(data.products ?? [])
    setLoading(false)
  }, [search])

  useEffect(() => { fetchInventory() }, [fetchInventory])

  const filtered = items.filter(i => {
    if (filter === 'low') return i.stock > 0 && i.stock <= i.lowStockThreshold
    if (filter === 'out') return i.stock === 0
    return true
  })

  const lowCount = items.filter(i => i.stock > 0 && i.stock <= i.lowStockThreshold).length
  const outCount = items.filter(i => i.stock === 0).length

  async function updateStock(id: string, stock: number) {
    setSaving(true)
    await adminFetch(`/api/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ stock }),
    })
    setEditing(null)
    setSaving(false)
    fetchInventory()
  }

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 24, fontFamily: 'system-ui, sans-serif', minHeight: '100vh', color: '#1a1a1a' },
    h1: { fontSize: 22, fontWeight: 700, letterSpacing: -0.5 },
    metric: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, padding: '14px 18px', textAlign: 'center' },
    metricVal: { fontSize: 24, fontWeight: 700 },
    table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb', fontSize: 13 },
    th: { padding: '10px 14px', textAlign: 'left' as const, fontWeight: 600, fontSize: 11, color: '#888', borderBottom: '1px solid #e0dfdb', background: '#f9f9f7' },
    td: { padding: '12px 14px', borderBottom: '1px solid #f0efeb', verticalAlign: 'middle' as const },
    btn: { padding: '5px 12px', borderRadius: 7, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600 },
    filterBtn: { padding: '7px 16px', borderRadius: 20, border: '1px solid #ddd', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' },
    stockInput: { width: 80, padding: '6px 8px', borderRadius: 7, border: '1.5px solid #6C47FF', fontSize: 13, fontFamily: 'inherit', textAlign: 'center' as const },
  }

  function stockColor(item: InventoryItem) {
    if (item.stock === 0) return { bg: '#FF5A4E18', color: '#C0392B' }
    if (item.stock <= item.lowStockThreshold) return { bg: '#FFB80018', color: '#8A6A00' }
    return { bg: '#00C9A718', color: '#007A65' }
  }

  return (
    <div style={s.page}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={s.h1}>Inventory</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{items.length} products tracked</div>
        </div>
        <button style={{ ...s.btn, background: '#00C9A718', color: '#007A65', padding: '9px 18px', fontSize: 13 }}>
          📥 Bulk Update CSV
        </button>
      </div>

      {/* Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12, marginBottom: 20 }}>
        <div style={{ ...s.metric, borderLeft: '3px solid #00C9A7' }}>
          <div style={{ ...s.metricVal, color: '#00C9A7' }}>{items.length}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>Total Products</div>
        </div>
        <div style={{ ...s.metric, borderLeft: '3px solid #FFB800' }}>
          <div style={{ ...s.metricVal, color: '#FFB800' }}>{lowCount}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>Low Stock</div>
        </div>
        <div style={{ ...s.metric, borderLeft: '3px solid #FF5A4E' }}>
          <div style={{ ...s.metricVal, color: '#FF5A4E' }}>{outCount}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>Out of Stock</div>
        </div>
        <div style={s.metric}>
          <div style={s.metricVal}>{items.filter(i => i.stock > i.lowStockThreshold).length}</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>Healthy Stock</div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        {(['all', 'low', 'out'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ ...s.filterBtn, background: filter === f ? '#6C47FF' : '#fff', color: filter === f ? '#fff' : '#444', borderColor: filter === f ? '#6C47FF' : '#ddd' }}>
            {f === 'all' ? `All (${items.length})` : f === 'low' ? `⚠️ Low Stock (${lowCount})` : `🔴 Out of Stock (${outCount})`}
          </button>
        ))}
        <input
          style={{ padding: '7px 14px', borderRadius: 8, border: '1px solid #ddd', fontSize: 13, fontFamily: 'inherit', marginLeft: 'auto', width: 220 }}
          placeholder="Search products..."
          value={search} onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>Loading inventory...</div>
      ) : (
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>Product</th>
              <th style={s.th}>SKU</th>
              <th style={s.th}>Category</th>
              <th style={s.th}>Price</th>
              <th style={s.th}>Sold</th>
              <th style={s.th}>Stock</th>
              <th style={s.th}>Threshold</th>
              <th style={s.th}>Update Stock</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(item => {
              const { bg, color } = stockColor(item)
              const isEditing = editing?.id === item.id
              return (
                <tr key={item.id}>
                  <td style={s.td}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {item.images[0] && (
                        <img src={item.images[0]} alt="" width={36} height={36} style={{ borderRadius: 6, objectFit: 'cover', border: '1px solid #e0dfdb', flexShrink: 0 }} />
                      )}
                      <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>{item.title}</div>
                    </div>
                  </td>
                  <td style={{ ...s.td, fontFamily: 'monospace', fontSize: 12, color: '#888' }}>{item.sku}</td>
                  <td style={{ ...s.td, fontSize: 12, color: '#888' }}>{item.category?.name}</td>
                  <td style={{ ...s.td, fontWeight: 600 }}>₹{Number(item.price).toLocaleString('en-IN')}</td>
                  <td style={{ ...s.td, color: '#888', fontSize: 12 }}>{item.salesCount} units</td>
                  <td style={s.td}>
                    <span style={{ fontSize: 12, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: bg, color }}>
                      {item.stock === 0 ? 'Out of Stock' : `${item.stock} units`}
                    </span>
                  </td>
                  <td style={{ ...s.td, color: '#888', fontSize: 12 }}>{item.lowStockThreshold} units</td>
                  <td style={s.td}>
                    {isEditing ? (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input
                          type="number" min="0" style={s.stockInput}
                          value={editing.stock}
                          onChange={e => setEditing(ed => ed ? { ...ed, stock: parseInt(e.target.value) || 0 } : null)}
                          autoFocus
                        />
                        <button onClick={() => updateStock(item.id, editing.stock)} disabled={saving}
                          style={{ ...s.btn, background: '#00C9A7', color: '#fff' }}>
                          {saving ? '...' : '✓'}
                        </button>
                        <button onClick={() => setEditing(null)} style={{ ...s.btn, background: '#f0efeb', color: '#444' }}>✕</button>
                      </div>
                    ) : (
                      <button onClick={() => setEditing({ id: item.id, stock: item.stock })}
                        style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF' }}>
                        Update
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}

      {filtered.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: 40, color: '#888' }}>
          {filter === 'low' ? '✅ No low stock items!' : filter === 'out' ? '✅ Everything is in stock!' : 'No products found'}
        </div>
      )}
    </div>
  )
}
