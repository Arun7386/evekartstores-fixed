// src/app/admin/products/page.tsx
'use client'
import { useState, useEffect, useCallback } from 'react'
import { adminFetch } from '@/lib/utils/admin-auth'

interface Product {
  id: string
  title: string
  sku: string
  price: number
  mrp: number
  stock: number
  gstRate: number
  isActive: boolean
  isFeatured: boolean
  badges: string[]
  avgRating: number
  reviewCount: number
  images: string[]
  category: { id: string; name: string }
  collection?: { name: string }
}

const EMPTY_FORM = {
  title: '', slug: '', description: '', shortDescription: '',
  price: '', mrp: '', costPrice: '', gstRate: '18', hsnCode: '',
  sku: '', stock: '0', lowStockThreshold: '10',
  weight: '', length: '', width: '', height: '',
  categoryId: '', collectionId: '', vendorId: '',
  tags: '', badges: '',
  isActive: true, isFeatured: false, isSubscribable: false,
  seoTitle: '', seoDescription: '',
  images: [] as string[],
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState({ ...EMPTY_FORM })
  const [saving, setSaving] = useState(false)
  const [categories, setCategories] = useState<{id:string;name:string}[]>([])
  const [aiGenerating, setAiGenerating] = useState(false)
  const [aiError, setAiError] = useState('')
  const [aiSuggestedTags, setAiSuggestedTags] = useState<string[]>([])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/products?page=${page}&limit=20${search ? `&q=${search}` : ''}`)
    const data = await res.json()
    setProducts(data.products ?? [])
    setTotal(data.pagination?.total ?? 0)
    setLoading(false)
  }, [page, search])

  useEffect(() => { fetchProducts() }, [fetchProducts])
  useEffect(() => {
    fetch('/api/categories').then(r => r.json()).then(d => setCategories(d.categories ?? []))
  }, [])

  function openAdd() {
    setEditingId(null)
    setForm({ ...EMPTY_FORM })
    setAiError(''); setAiSuggestedTags([])
    setShowModal(true)
  }

  function openEdit(p: Product) {
    setEditingId(p.id)
    setForm({
      ...EMPTY_FORM,
      title: p.title, sku: p.sku,
      price: String(p.price), mrp: String(p.mrp),
      gstRate: String(p.gstRate), stock: String(p.stock),
      isActive: p.isActive, isFeatured: p.isFeatured,
      badges: p.badges.join(', '),
      categoryId: p.category?.id ?? '',
      images: p.images,
    })
    setAiError(''); setAiSuggestedTags([])
    setShowModal(true)
  }

  async function save() {
    setSaving(true)
    const payload = {
      ...form,
      price: parseFloat(form.price),
      mrp: parseFloat(form.mrp),
      stock: parseInt(form.stock),
      gstRate: parseInt(form.gstRate),
      tags: form.tags.split(',').map(t => t.trim()).filter(Boolean),
      badges: form.badges.split(',').map(b => b.trim()).filter(Boolean),
    }
    const url = editingId ? `/api/products/${editingId}` : '/api/products'
    const method = editingId ? 'PATCH' : 'POST'
    const res = await adminFetch(url, { method, body: JSON.stringify(payload) })
    if (res.ok) {
      setShowModal(false)
      fetchProducts()
    }
    setSaving(false)
  }

  async function generateWithAI() {
    if (!form.title.trim()) { setAiError('Enter a product title first'); return }
    const categoryName = categories.find(c => c.id === form.categoryId)?.name
    if (!categoryName) { setAiError('Select a category first'); return }

    setAiGenerating(true)
    setAiError('')
    try {
      const res = await adminFetch('/api/admin/ai/generate-description', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          category: categoryName,
          keyAttributes: form.tags ? form.tags.split(',').map(t => t.trim()).filter(Boolean) : undefined,
        }),
      })
      const data = await res.json()
      if (!res.ok) { setAiError(data.error ?? 'Generation failed'); setAiGenerating(false); return }

      setForm(f => ({
        ...f,
        description: data.description,
        shortDescription: data.shortDescription,
        seoTitle: data.seoTitle,
        seoDescription: data.shortDescription,
        tags: [...new Set([...f.tags.split(',').map((t: string) => t.trim()).filter(Boolean), ...data.suggestedTags])].join(', '),
      }))
      setAiSuggestedTags(data.suggestedTags ?? [])
    } catch {
      setAiError('Network error — could not reach the AI service')
    }
    setAiGenerating(false)
  }

  async function toggleActive(id: string, current: boolean) {
    await adminFetch(`/api/products/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !current }),
    })
    fetchProducts()
  }

  async function deleteProduct(id: string) {
    if (!confirm('Archive this product? It will be hidden from the store.')) return
    await adminFetch(`/api/products/${id}`, { method: 'DELETE' })
    fetchProducts()
  }

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 24, fontFamily: 'system-ui, sans-serif', background: '#f7f7f5', minHeight: '100vh', color: '#1a1a1a' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 },
    h1: { fontSize: 22, fontWeight: 700, letterSpacing: -0.5 },
    btn: { padding: '9px 18px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 },
    btnPrimary: { background: '#6C47FF', color: '#fff' },
    search: { padding: '8px 14px', borderRadius: 8, border: '1px solid #ddd', fontSize: 13, width: 280, fontFamily: 'inherit' },
    table: { width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb', fontSize: 13 },
    th: { padding: '10px 12px', textAlign: 'left' as const, fontWeight: 600, fontSize: 11, color: '#888', borderBottom: '1px solid #e0dfdb', background: '#f9f9f7' },
    td: { padding: '10px 12px', borderBottom: '1px solid #f0efeb', verticalAlign: 'middle' as const },
    badge: { fontSize: 10, padding: '2px 7px', borderRadius: 10, fontWeight: 600 },
    overlay: { position: 'fixed' as const, inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
    modal: { background: '#fff', borderRadius: 16, width: '100%', maxWidth: 720, maxHeight: '90vh', overflowY: 'auto' as const },
    modalHead: { padding: '20px 24px', borderBottom: '1px solid #e0dfdb', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
    modalBody: { padding: 24, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 },
    label: { fontSize: 11, fontWeight: 600, color: '#666', marginBottom: 4, display: 'block' },
    input: { width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', fontSize: 13, fontFamily: 'inherit' },
    fullCol: { gridColumn: '1 / -1' as const },
    modalFoot: { padding: '16px 24px', borderTop: '1px solid #e0dfdb', display: 'flex', justifyContent: 'flex-end', gap: 10 },
  }

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>Products</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{total} total products</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <input style={s.search} placeholder="Search products..." value={search}
            onChange={e => { setSearch(e.target.value); setPage(1) }} />
          <button style={{ ...s.btn, background: '#f0efeb', color: '#444' }}>📥 Import CSV</button>
          <button style={{ ...s.btn, ...s.btnPrimary }} onClick={openAdd}>+ Add Product</button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: 60, color: '#888' }}>Loading products...</div>
      ) : (
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>Product</th>
              <th style={s.th}>SKU</th>
              <th style={s.th}>Price</th>
              <th style={s.th}>Stock</th>
              <th style={s.th}>GST</th>
              <th style={s.th}>Rating</th>
              <th style={s.th}>Status</th>
              <th style={s.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id} style={{ transition: 'background .1s' }}>
                <td style={s.td}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {p.images[0] && (
                      <img src={p.images[0]} alt="" width={40} height={40}
                        style={{ borderRadius: 6, objectFit: 'cover', border: '1px solid #e0dfdb' }} />
                    )}
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{p.title}</div>
                      <div style={{ fontSize: 11, color: '#888', marginTop: 1 }}>{p.category?.name}</div>
                      {p.badges.map(b => (
                        <span key={b} style={{ ...s.badge, background: '#6C47FF18', color: '#6C47FF', marginRight: 4 }}>{b}</span>
                      ))}
                    </div>
                  </div>
                </td>
                <td style={{ ...s.td, color: '#888', fontFamily: 'monospace', fontSize: 12 }}>{p.sku}</td>
                <td style={s.td}>
                  <div style={{ fontWeight: 600 }}>₹{Number(p.price).toLocaleString('en-IN')}</div>
                  <div style={{ fontSize: 11, color: '#aaa', textDecoration: 'line-through' }}>₹{Number(p.mrp).toLocaleString('en-IN')}</div>
                </td>
                <td style={s.td}>
                  <span style={{
                    ...s.badge,
                    background: p.stock === 0 ? '#FF5A4E18' : p.stock < 10 ? '#FFB80018' : '#00C9A718',
                    color: p.stock === 0 ? '#C0392B' : p.stock < 10 ? '#8A6A00' : '#007A65',
                    padding: '3px 8px',
                  }}>
                    {p.stock === 0 ? 'Out of Stock' : `${p.stock} units`}
                  </span>
                </td>
                <td style={{ ...s.td, color: '#888' }}>{p.gstRate}%</td>
                <td style={s.td}>
                  <span style={{ color: '#FFB800' }}>{'★'.repeat(Math.round(Number(p.avgRating)))}</span>
                  <span style={{ fontSize: 11, color: '#888', marginLeft: 4 }}>({p.reviewCount})</span>
                </td>
                <td style={s.td}>
                  <span style={{
                    ...s.badge, padding: '3px 8px',
                    background: p.isActive ? '#00C9A718' : '#f0efeb',
                    color: p.isActive ? '#007A65' : '#888',
                  }}>
                    {p.isActive ? 'Active' : 'Hidden'}
                  </span>
                </td>
                <td style={s.td}>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => openEdit(p)}
                      style={{ ...s.btn, padding: '5px 10px', background: '#6C47FF18', color: '#6C47FF', fontSize: 12 }}>
                      Edit
                    </button>
                    <button onClick={() => toggleActive(p.id, p.isActive)}
                      style={{ ...s.btn, padding: '5px 10px', background: '#f0efeb', color: '#444', fontSize: 12 }}>
                      {p.isActive ? 'Hide' : 'Show'}
                    </button>
                    <button onClick={() => deleteProduct(p.id)}
                      style={{ ...s.btn, padding: '5px 10px', background: '#FF5A4E18', color: '#C0392B', fontSize: 12 }}>
                      Archive
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {/* Pagination */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 20 }}>
        {[...Array(Math.ceil(total / 20))].slice(0, 10).map((_, i) => (
          <button key={i} onClick={() => setPage(i + 1)}
            style={{ ...s.btn, padding: '6px 12px', background: page === i + 1 ? '#6C47FF' : '#fff', color: page === i + 1 ? '#fff' : '#444', border: '1px solid #ddd' }}>
            {i + 1}
          </button>
        ))}
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div style={s.modal}>
            <div style={s.modalHead}>
              <span style={{ fontSize: 16, fontWeight: 700 }}>{editingId ? 'Edit Product' : 'Add New Product'}</span>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#888' }}>×</button>
            </div>
            <div style={s.modalBody}>
              <div style={s.fullCol}>
                <label style={s.label}>Product Title *</label>
                <input style={s.input} value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Premium Blue Denim Jacket" />
              </div>
              <div>
                <label style={s.label}>SKU *</label>
                <input style={s.input} value={form.sku} onChange={e => setForm(f => ({ ...f, sku: e.target.value }))} placeholder="EK-FAH-001" />
              </div>
              <div>
                <label style={s.label}>URL Slug</label>
                <input style={s.input} value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} placeholder="auto-generated from title" />
              </div>
              <div>
                <label style={s.label}>Price (₹) *</label>
                <input style={s.input} type="number" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} placeholder="999" />
              </div>
              <div>
                <label style={s.label}>MRP (₹) *</label>
                <input style={s.input} type="number" value={form.mrp} onChange={e => setForm(f => ({ ...f, mrp: e.target.value }))} placeholder="1499" />
              </div>
              <div>
                <label style={s.label}>Stock Quantity</label>
                <input style={s.input} type="number" value={form.stock} onChange={e => setForm(f => ({ ...f, stock: e.target.value }))} />
              </div>
              <div>
                <label style={s.label}>GST Rate (%)</label>
                <select style={s.input} value={form.gstRate} onChange={e => setForm(f => ({ ...f, gstRate: e.target.value }))}>
                  <option value="0">0% (Exempt)</option>
                  <option value="5">5%</option>
                  <option value="12">12%</option>
                  <option value="18">18%</option>
                  <option value="28">28%</option>
                </select>
              </div>
              <div>
                <label style={s.label}>Category</label>
                <select style={s.input} value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}>
                  <option value="">Select category</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label style={s.label}>Weight (kg)</label>
                <input style={s.input} type="number" step="0.01" value={form.weight} onChange={e => setForm(f => ({ ...f, weight: e.target.value }))} placeholder="0.5" />
              </div>
              <div>
                <label style={s.label}>Badges (comma separated)</label>
                <input style={s.input} value={form.badges} onChange={e => setForm(f => ({ ...f, badges: e.target.value }))} placeholder="NEW, HOT, SALE" />
              </div>
              <div>
                <label style={s.label}>Tags (comma separated)</label>
                <input style={s.input} value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))} placeholder="jacket, denim, men" />
              </div>
              <div style={s.fullCol}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <label style={{ ...s.label, marginBottom: 0 }}>Description *</label>
                  <button type="button" onClick={generateWithAI} disabled={aiGenerating}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 5, padding: '5px 12px', borderRadius: 7,
                      border: 'none', cursor: aiGenerating ? 'default' : 'pointer', fontFamily: 'inherit',
                      fontSize: 11, fontWeight: 600, background: '#6C47FF18', color: '#6C47FF',
                      opacity: aiGenerating ? 0.7 : 1,
                    }}>
                    {aiGenerating ? '✨ Generating...' : '✨ Generate with AI'}
                  </button>
                </div>
                <textarea style={{ ...s.input, height: 100, resize: 'vertical' }}
                  value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Product description... or click 'Generate with AI' above (requires a title and category first)" />
                {aiError && (
                  <div style={{ fontSize: 11, color: '#C0392B', marginTop: 5, background: '#FF5A4E12', padding: '6px 10px', borderRadius: 6 }}>
                    ⚠️ {aiError}
                  </div>
                )}
                {aiSuggestedTags.length > 0 && !aiError && (
                  <div style={{ fontSize: 11, color: '#007A65', marginTop: 5 }}>
                    ✅ Generated description, SEO fields, and {aiSuggestedTags.length} suggested tags below — review before saving.
                  </div>
                )}
              </div>
              <div style={s.fullCol}>
                <label style={s.label}>SEO Title</label>
                <input style={s.input} value={form.seoTitle} onChange={e => setForm(f => ({ ...f, seoTitle: e.target.value }))} placeholder="Buy Premium Blue Denim Jacket Online | EveKart" />
              </div>
              <div style={s.fullCol}>
                <label style={s.label}>SEO Description</label>
                <input style={s.input} value={form.seoDescription} onChange={e => setForm(f => ({ ...f, seoDescription: e.target.value }))} />
              </div>
              <div style={{ ...s.fullCol, display: 'flex', gap: 20 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} />
                  Active (visible on store)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={form.isFeatured} onChange={e => setForm(f => ({ ...f, isFeatured: e.target.checked }))} />
                  Featured (show on homepage)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 13 }}>
                  <input type="checkbox" checked={form.isSubscribable} onChange={e => setForm(f => ({ ...f, isSubscribable: e.target.checked }))} />
                  Subscription product
                </label>
              </div>
            </div>
            <div style={s.modalFoot}>
              <button onClick={() => setShowModal(false)} style={{ ...s.btn, background: '#f0efeb', color: '#444' }}>Cancel</button>
              <button onClick={save} disabled={saving} style={{ ...s.btn, ...s.btnPrimary, opacity: saving ? 0.7 : 1 }}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Product'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
