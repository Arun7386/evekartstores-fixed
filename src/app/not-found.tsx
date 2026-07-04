// src/app/not-found.tsx
import Link from 'next/link'

export default function NotFound() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif', background: '#f7f7f5', padding: 24 }}>
      <div style={{ textAlign: 'center', maxWidth: 480 }}>
        <div style={{ fontSize: 80, fontWeight: 800, color: '#6C47FF', letterSpacing: -4, lineHeight: 1 }}>404</div>
        <div style={{ fontSize: 22, fontWeight: 700, margin: '16px 0 8px', color: '#1a1a1a' }}>Page not found</div>
        <p style={{ fontSize: 14, color: '#888', marginBottom: 28, lineHeight: 1.7 }}>
          The page you're looking for doesn't exist or has been moved. Try searching for what you need.
        </p>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link href="/" style={{ padding: '11px 24px', borderRadius: 8, background: '#6C47FF', color: '#fff', fontWeight: 700, textDecoration: 'none', fontSize: 14 }}>
            Go to Homepage
          </Link>
          <Link href="/products" style={{ padding: '11px 24px', borderRadius: 8, border: '1px solid #e0dfdb', background: '#fff', color: '#444', fontWeight: 600, textDecoration: 'none', fontSize: 14 }}>
            Browse Products
          </Link>
        </div>
        <div style={{ marginTop: 40, display: 'flex', gap: 20, justifyContent: 'center', flexWrap: 'wrap' }}>
          {['Fashion', 'Electronics', 'Home & Furniture', 'Beauty & Care'].map(cat => (
            <Link key={cat} href={`/category/${cat.toLowerCase().replace(/[^a-z]+/g, '-')}`}
              style={{ fontSize: 13, color: '#6C47FF', textDecoration: 'none', fontWeight: 500 }}>
              {cat}
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}
