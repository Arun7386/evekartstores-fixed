'use client'
// src/components/layout/StorefrontNav.tsx
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCart, useAuth } from '@/store'

const CATEGORIES = [
  { name: 'Fashion', slug: 'fashion' },
  { name: 'Electronics', slug: 'electronics' },
  { name: 'Mobile Accessories', slug: 'mobile-accessories' },
  { name: 'Home & Furniture', slug: 'home-furniture' },
  { name: 'Beauty & Care', slug: 'beauty-personal-care' },
  { name: 'Sports & Fitness', slug: 'sports-fitness' },
  { name: 'Kitchen', slug: 'kitchen' },
  { name: 'Toys & Baby', slug: 'toys-baby-care' },
]

export default function StorefrontNav() {
  const router = useRouter()
  const [search, setSearch] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const cart = useCart()
  const auth = useAuth()
  const itemCount = cart.itemCount()

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (search.trim()) router.push(`/search?q=${encodeURIComponent(search.trim())}`)
  }

  const s: Record<string, React.CSSProperties> = {
    nav: {
      position: 'sticky', top: 0, zIndex: 200, background: '#fff',
      borderBottom: '1px solid #e0dfdb', boxShadow: '0 1px 8px rgba(0,0,0,.06)',
    },
    top: {
      display: 'flex', alignItems: 'center', gap: 12, padding: '0 24px',
      height: 60, maxWidth: 1400, margin: '0 auto',
    },
    logo: { fontSize: 18, fontWeight: 800, textDecoration: 'none', color: '#1a1a1a', whiteSpace: 'nowrap' as const, flexShrink: 0 },
    searchWrap: { flex: 1, maxWidth: 560, position: 'relative' as const },
    searchInput: {
      width: '100%', padding: '9px 16px 9px 42px', borderRadius: 24,
      border: '1.5px solid #e0dfdb', fontSize: 14, fontFamily: 'inherit',
      background: '#f7f7f5', outline: 'none', transition: 'border-color .15s',
    },
    searchIcon: { position: 'absolute' as const, left: 14, top: '50%', transform: 'translateY(-50%)', color: '#aaa', fontSize: 16, pointerEvents: 'none' as const },
    navActions: { display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto', flexShrink: 0 },
    iconBtn: {
      display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px',
      borderRadius: 8, border: 'none', background: 'transparent', cursor: 'pointer',
      fontSize: 13, color: '#444', fontFamily: 'inherit', fontWeight: 500, transition: 'background .15s',
    },
    cartBtn: {
      display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px',
      borderRadius: 8, border: 'none', background: '#6C47FF', cursor: 'pointer',
      fontSize: 13, color: '#fff', fontFamily: 'inherit', fontWeight: 600, position: 'relative' as const,
    },
    cartBadge: {
      position: 'absolute' as const, top: -6, right: -6, background: '#FF5A4E',
      color: '#fff', width: 18, height: 18, borderRadius: '50%', fontSize: 10,
      fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center',
    },
    catBar: {
      borderTop: '1px solid #f0efeb', padding: '0 24px', overflow: 'auto',
    },
    catList: { display: 'flex', gap: 0, listStyle: 'none', maxWidth: 1400, margin: '0 auto' },
    catLink: {
      display: 'block', padding: '10px 14px', fontSize: 13, fontWeight: 500,
      textDecoration: 'none', color: '#555', whiteSpace: 'nowrap' as const,
      transition: 'color .15s', borderBottom: '2px solid transparent',
    },
  }

  return (
    <nav style={s.nav}>
      <div style={s.top}>
        {/* Logo */}
        <Link href="/" style={s.logo}>
          Eve<span style={{ color: '#6C47FF' }}>Kart</span>
        </Link>

        {/* Search */}
        <form onSubmit={handleSearch} style={s.searchWrap}>
          <span style={s.searchIcon}>🔍</span>
          <input
            style={s.searchInput}
            placeholder="Search for products, brands..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onFocus={e => { (e.target as HTMLInputElement).style.borderColor = '#6C47FF' }}
            onBlur={e => { (e.target as HTMLInputElement).style.borderColor = '#e0dfdb' }}
          />
        </form>

        {/* Actions */}
        <div style={s.navActions}>
          {auth.user ? (
            <Link href="/account" style={{ ...s.iconBtn, textDecoration: 'none' }}>
              👤 {auth.user.name?.split(' ')[0] ?? 'Account'}
            </Link>
          ) : (
            <button style={s.iconBtn} onClick={() => document.dispatchEvent(new Event('openAuthModal'))}>
              👤 Login
            </button>
          )}
          <Link href="/wishlist" style={{ ...s.iconBtn, textDecoration: 'none' }}>
            🤍 Wishlist
          </Link>
          <button style={s.cartBtn} onClick={() => cart.openCart()}>
            🛒 Cart
            {itemCount > 0 && <span style={s.cartBadge}>{itemCount > 99 ? '99+' : itemCount}</span>}
          </button>
        </div>
      </div>

      {/* Category bar */}
      <div style={s.catBar}>
        <ul style={s.catList}>
          <li>
            <Link href="/products" style={s.catLink}>All Products</Link>
          </li>
          {CATEGORIES.map(cat => (
            <li key={cat.slug}>
              <Link
                href={`/category/${cat.slug}`}
                style={s.catLink}
                onMouseEnter={e => { (e.target as HTMLElement).style.color = '#6C47FF'; (e.target as HTMLElement).style.borderBottomColor = '#6C47FF' }}
                onMouseLeave={e => { (e.target as HTMLElement).style.color = '#555'; (e.target as HTMLElement).style.borderBottomColor = 'transparent' }}
              >
                {cat.name}
              </Link>
            </li>
          ))}
          <li>
            <Link href="/products?sort=popular" style={{ ...s.catLink, color: '#FF5A4E', fontWeight: 600 }}>
              🔥 Flash Sale
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  )
}
