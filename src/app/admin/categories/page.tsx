// src/app/admin/categories/page.tsx
'use client'
import { useState, useEffect } from 'react'

interface Collection { id: string; name: string; slug: string; isActive: boolean; sortOrder: number }
interface Category {
  id: string; name: string; slug: string; icon?: string
  isActive: boolean; sortOrder: number; collections: Collection[]
}

const DEFAULT_CATEGORIES = [
  { icon: '👗', name: 'Fashion' }, { icon: '📱', name: 'Mobile Accessories' },
  { icon: '💻', name: 'Electronics' }, { icon: '⌚', name: 'Smart Gadgets' },
  { icon: '🛋️', name: 'Home & Furniture' }, { icon: '🍳', name: 'Kitchen' },
  { icon: '💄', name: 'Beauty & Personal Care' }, { icon: '🧸', name: 'Toys & Baby Care' },
  { icon: '🏋️', name: 'Sports & Fitness' }, { icon: '🐾', name: 'Pet Store' },
  { icon: '🏍️', name: 'Bike Accessories' }, { icon: '📚', name: 'Books' },
  { icon: '👟', name: 'Footwear' }, { icon: '🎁', name: 'Gifting' }, { icon: '✈️', name: 'Travel' },
]

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [showCatModal, setShowCatModal] = useState(false)
  const [showColModal, setShowColModal] = useState<{ categoryId: string; collection?: Collection } | null>(null)
  const [editCat, setEditCat] = useState<Category | null>(null)
  const [catForm, setCatForm] = useState({ name: '', slug: '', icon: '', description: '', seoTitle: '', seoDesc: '', isActive: true })
  const [colForm, setColForm] = useState({ name: '', slug: '', description: '', seoTitle: '', isActive: true })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    // Seed with default categories for demo
    setCategories(DEFAULT_CATEGORIES.map((c, i) => ({
      id: String(i + 1), name: c.name, slug: c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      icon: c.icon, isActive: true, sortOrder: i, collections: [],
    })))
  }, [])

  function openAddCat() {
    setEditCat(null)
    setCatForm({ name: '', slug: '', icon: '', description: '', seoTitle: '', seoDesc: '', isActive: true })
    setShowCatModal(true)
  }
  function openEditCat(cat: Category) {
    setEditCat(cat)
    setCatForm({ name: cat.name, slug: cat.slug, icon: cat.icon ?? '', description: '', seoTitle: '', seoDesc: '', isActive: cat.isActive })
    setShowCatModal(true)
  }

  function saveCat() {
    setSaving(true)
    if (editCat) {
      setCategories(cats => cats.map(c => c.id === editCat.id ? { ...c, ...catForm } : c))
    } else {
      const newCat: Category = {
        id: String(Date.now()), name: catForm.name,
        slug: catForm.slug || catForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        icon: catForm.icon, isActive: catForm.isActive, sortOrder: categories.length, collections: [],
      }
      setCategories(cats => [...cats, newCat])
    }
    setSaving(false)
    setShowCatModal(false)
  }

  function deleteCategory(id: string) {
    if (!confirm('Delete this category? Products will need to be reassigned.')) return
    setCategories(cats => cats.filter(c => c.id !== id))
  }

  function saveCollection() {
    if (!showColModal) return
    setSaving(true)
    const { categoryId, collection } = showColModal
    setCategories(cats => cats.map(cat => {
      if (cat.id !== categoryId) return cat
      if (collection) {
        return { ...cat, collections: cat.collections.map(col => col.id === collection.id ? { ...col, ...colForm } : col) }
      } else {
        const newCol: Collection = {
          id: String(Date.now()), name: colForm.name,
          slug: colForm.slug || colForm.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          isActive: colForm.isActive, sortOrder: cat.collections.length,
        }
        return { ...cat, collections: [...cat.collections, newCol] }
      }
    }))
    setSaving(false)
    setShowColModal(null)
    setColForm({ name: '', slug: '', description: '', seoTitle: '', isActive: true })
  }

  function deleteCollection(catId: string, colId: string) {
    if (!confirm('Delete this collection?')) return
    setCategories(cats => cats.map(c => c.id === catId ? { ...c, collections: c.collections.filter(col => col.id !== colId) } : c))
  }

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 24, fontFamily: 'system-ui, sans-serif', minHeight: '100vh', color: '#1a1a1a' },
    h1: { fontSize: 22, fontWeight: 700, letterSpacing: -0.5 },
    btn: { padding: '7px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 600 },
    catRow: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 10, marginBottom: 8, overflow: 'hidden' },
    catHeader: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', cursor: 'pointer' },
    input: { width: '100%', padding: '8px 12px', borderRadius: 8, border: '1px solid #ddd', fontSize: 13, fontFamily: 'inherit' },
    label: { fontSize: 11, fontWeight: 600, color: '#666', marginBottom: 4, display: 'block' },
    overlay: { position: 'fixed' as const, inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 },
    modal: { background: '#fff', borderRadius: 14, width: '100%', maxWidth: 520, overflow: 'hidden' },
    modalHead: { padding: '18px 22px', borderBottom: '1px solid #e0dfdb', display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
    modalBody: { padding: 22, display: 'flex', flexDirection: 'column' as const, gap: 14 },
    modalFoot: { padding: '14px 22px', borderTop: '1px solid #e0dfdb', display: 'flex', justifyContent: 'flex-end', gap: 10 },
  }

  return (
    <div style={s.page}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
        <div>
          <h1 style={s.h1}>Categories & Collections</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 2 }}>{categories.length} categories · Add unlimited collections per category</div>
        </div>
        <button onClick={openAddCat} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '9px 18px', fontSize: 13 }}>
          + Add Category
        </button>
      </div>

      {/* Category List */}
      {categories.map(cat => (
        <div key={cat.id} style={s.catRow}>
          {/* Category Header */}
          <div style={s.catHeader} onClick={() => setExpanded(expanded === cat.id ? null : cat.id)}>
            <span style={{ fontSize: 22 }}>{cat.icon}</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{cat.name}</div>
              <div style={{ fontSize: 11, color: '#888' }}>/{cat.slug} · {cat.collections.length} collections</div>
            </div>
            <span style={{
              fontSize: 10, padding: '2px 8px', borderRadius: 10, fontWeight: 600,
              background: cat.isActive ? '#00C9A718' : '#f0efeb',
              color: cat.isActive ? '#007A65' : '#888',
            }}>
              {cat.isActive ? 'Active' : 'Hidden'}
            </span>
            <div style={{ display: 'flex', gap: 6 }} onClick={e => e.stopPropagation()}>
              <button onClick={() => openEditCat(cat)} style={{ ...s.btn, background: '#6C47FF18', color: '#6C47FF' }}>Edit</button>
              <button onClick={() => deleteCategory(cat.id)} style={{ ...s.btn, background: '#FF5A4E18', color: '#C0392B' }}>Delete</button>
            </div>
            <span style={{ color: '#888', fontSize: 18 }}>{expanded === cat.id ? '▲' : '▼'}</span>
          </div>

          {/* Collections */}
          {expanded === cat.id && (
            <div style={{ borderTop: '1px solid #f0efeb', padding: '12px 16px 16px 16px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                {cat.collections.map(col => (
                  <div key={col.id} style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    background: '#f0efeb', borderRadius: 8, padding: '6px 10px',
                    fontSize: 12, fontWeight: 500,
                  }}>
                    <span>{col.name}</span>
                    <button
                      onClick={() => { setShowColModal({ categoryId: cat.id, collection: col }); setColForm({ name: col.name, slug: col.slug, description: '', seoTitle: '', isActive: col.isActive }) }}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6C47FF', fontSize: 11, padding: 0 }}>
                      edit
                    </button>
                    <button onClick={() => deleteCollection(cat.id, col.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#C0392B', fontSize: 11, padding: 0 }}>
                      ×
                    </button>
                  </div>
                ))}
                {cat.collections.length === 0 && (
                  <span style={{ fontSize: 12, color: '#aaa', fontStyle: 'italic' }}>No collections yet</span>
                )}
              </div>
              <button
                onClick={() => { setShowColModal({ categoryId: cat.id }); setColForm({ name: '', slug: '', description: '', seoTitle: '', isActive: true }) }}
                style={{ ...s.btn, background: '#6C47FF', color: '#fff', fontSize: 12 }}>
                + Add Collection
              </button>
            </div>
          )}
        </div>
      ))}

      {/* Category Modal */}
      {showCatModal && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setShowCatModal(false)}>
          <div style={s.modal}>
            <div style={s.modalHead}>
              <span style={{ fontWeight: 700 }}>{editCat ? 'Edit Category' : 'Add New Category'}</span>
              <button onClick={() => setShowCatModal(false)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#888' }}>×</button>
            </div>
            <div style={s.modalBody}>
              <div>
                <label style={s.label}>Category Name *</label>
                <input style={s.input} value={catForm.name} onChange={e => setCatForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Fashion" />
              </div>
              <div>
                <label style={s.label}>Icon (emoji)</label>
                <input style={s.input} value={catForm.icon} onChange={e => setCatForm(f => ({ ...f, icon: e.target.value }))} placeholder="👗" />
              </div>
              <div>
                <label style={s.label}>URL Slug</label>
                <input style={s.input} value={catForm.slug} onChange={e => setCatForm(f => ({ ...f, slug: e.target.value }))} placeholder="auto-generated" />
              </div>
              <div>
                <label style={s.label}>SEO Title</label>
                <input style={s.input} value={catForm.seoTitle} onChange={e => setCatForm(f => ({ ...f, seoTitle: e.target.value }))} />
              </div>
              <div>
                <label style={s.label}>SEO Description</label>
                <input style={s.input} value={catForm.seoDesc} onChange={e => setCatForm(f => ({ ...f, seoDesc: e.target.value }))} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={catForm.isActive} onChange={e => setCatForm(f => ({ ...f, isActive: e.target.checked }))} />
                Active (visible in store navigation)
              </label>
            </div>
            <div style={s.modalFoot}>
              <button onClick={() => setShowCatModal(false)} style={{ ...s.btn, background: '#f0efeb', color: '#444', padding: '8px 16px' }}>Cancel</button>
              <button onClick={saveCat} disabled={saving} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '8px 16px' }}>
                {saving ? 'Saving...' : editCat ? 'Save Changes' : 'Create Category'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Collection Modal */}
      {showColModal && (
        <div style={s.overlay} onClick={e => e.target === e.currentTarget && setShowColModal(null)}>
          <div style={s.modal}>
            <div style={s.modalHead}>
              <span style={{ fontWeight: 700 }}>{showColModal.collection ? 'Edit Collection' : 'Add New Collection'}</span>
              <button onClick={() => setShowColModal(null)} style={{ background: 'none', border: 'none', fontSize: 20, cursor: 'pointer', color: '#888' }}>×</button>
            </div>
            <div style={s.modalBody}>
              <div>
                <label style={s.label}>Collection Name *</label>
                <input style={s.input} value={colForm.name} onChange={e => setColForm(f => ({ ...f, name: e.target.value }))} placeholder="e.g. Men's Wear" />
              </div>
              <div>
                <label style={s.label}>URL Slug</label>
                <input style={s.input} value={colForm.slug} onChange={e => setColForm(f => ({ ...f, slug: e.target.value }))} placeholder="auto-generated" />
              </div>
              <div>
                <label style={s.label}>Description</label>
                <textarea style={{ ...s.input, height: 80 }} value={colForm.description} onChange={e => setColForm(f => ({ ...f, description: e.target.value }))} />
              </div>
              <div>
                <label style={s.label}>SEO Title</label>
                <input style={s.input} value={colForm.seoTitle} onChange={e => setColForm(f => ({ ...f, seoTitle: e.target.value }))} />
              </div>
              <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
                <input type="checkbox" checked={colForm.isActive} onChange={e => setColForm(f => ({ ...f, isActive: e.target.checked }))} />
                Active
              </label>
            </div>
            <div style={s.modalFoot}>
              <button onClick={() => setShowColModal(null)} style={{ ...s.btn, background: '#f0efeb', color: '#444', padding: '8px 16px' }}>Cancel</button>
              <button onClick={saveCollection} disabled={saving} style={{ ...s.btn, background: '#6C47FF', color: '#fff', padding: '8px 16px' }}>
                {saving ? 'Saving...' : showColModal.collection ? 'Save Changes' : 'Create Collection'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
