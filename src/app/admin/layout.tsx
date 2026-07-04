// src/app/admin/layout.tsx
'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { ReactNode, useEffect } from 'react'
import { useAdminAuth } from '@/lib/utils/admin-auth'

const navItems = [
  { href: '/admin/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/admin/products', icon: '📦', label: 'Products' },
  { href: '/admin/categories', icon: '🗂', label: 'Categories' },
  { href: '/admin/orders', icon: '🛒', label: 'Orders' },
  { href: '/admin/inventory', icon: '📋', label: 'Inventory' },
  { href: '/admin/gst', icon: '🧾', label: 'GST & Finance' },
  { href: '/admin/vendors', icon: '🤝', label: 'Vendors' },
  { href: '/admin/coupons', icon: '🎟', label: 'Coupons' },
  { href: '/admin/staff', icon: '👥', label: 'Staff' },
  { divider: true },
  { href: '/', icon: '🏪', label: 'View Store', external: true },
]

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const adminUser = useAdminAuth(s => s.adminUser)
  const clearAdminSession = useAdminAuth(s => s.clearAdminSession)

  const isLoginPage = pathname === '/admin/login'

  // Route guard: every /admin/* page except the login page itself requires
  // an active admin session. Runs client-side because the admin token lives
  // in localStorage (via zustand persist), not a cookie — see the note in
  // admin-auth.ts about why admin and customer sessions are kept separate.
  useEffect(() => {
    if (!isLoginPage && !adminUser) {
      router.replace('/admin/login')
    }
  }, [isLoginPage, adminUser, router])

  if (isLoginPage) return <>{children}</>

  // Don't flash the full admin shell (sidebar, nav) while the redirect to
  // /admin/login is in flight for an unauthenticated visitor.
  if (!adminUser) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#1a1a2e', color: 'rgba(255,255,255,.6)', fontFamily: 'system-ui, sans-serif', fontSize: 13 }}>
        Checking admin session...
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#f7f7f5' }}>
      {/* Sidebar */}
      <aside style={{
        width: 220, background: '#1a1a2e', flexShrink: 0,
        display: 'flex', flexDirection: 'column',
        position: 'sticky', top: 0, height: '100vh', overflowY: 'auto',
      }}>
        <div style={{ padding: '20px 16px 16px', borderBottom: '1px solid rgba(255,255,255,.1)' }}>
          <div style={{ fontSize: 16, fontWeight: 700, color: '#fff', letterSpacing: -0.5 }}>
            Eve<span style={{ color: '#6C47FF' }}>Kart</span> Admin
          </div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,.4)', marginTop: 2 }}>{adminUser.name} · {adminUser.role.replace(/_/g, ' ')}</div>
        </div>
        <nav style={{ flex: 1, padding: '8px 8px' }}>
          {navItems.map((item, i) =>
            item.divider ? (
              <div key={i} style={{ height: 1, background: 'rgba(255,255,255,.08)', margin: '8px 0' }} />
            ) : (
              <Link
                key={item.href}
                href={item.href!}
                style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 12px', borderRadius: 8, marginBottom: 2,
                  fontSize: 13, textDecoration: 'none',
                  background: pathname === item.href ? 'rgba(108,71,255,.3)' : 'transparent',
                  color: pathname === item.href ? '#fff' : 'rgba(255,255,255,.6)',
                  transition: 'all .15s',
                }}
              >
                <span style={{ fontSize: 16 }}>{item.icon}</span>
                {item.label}
              </Link>
            )
          )}
          <button
            onClick={() => { clearAdminSession(); router.push('/admin/login') }}
            style={{
              display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left',
              padding: '9px 12px', borderRadius: 8, marginTop: 8, border: 'none', background: 'transparent',
              fontSize: 13, color: 'rgba(255,90,78,.8)', cursor: 'pointer', fontFamily: 'inherit',
            }}
          >
            <span style={{ fontSize: 16 }}>🚪</span> Log Out
          </button>
        </nav>
        <div style={{ padding: '12px 16px', borderTop: '1px solid rgba(255,255,255,.08)', fontSize: 11, color: 'rgba(255,255,255,.3)' }}>
          EveKart Stores v1.0.0
        </div>
      </aside>

      {/* Main Content */}
      <main style={{ flex: 1, overflowY: 'auto' }}>
        {children}
      </main>
    </div>
  )
}
