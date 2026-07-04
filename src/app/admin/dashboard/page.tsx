// src/app/admin/dashboard/page.tsx
'use client'
import { useState, useEffect } from 'react'
import Link from 'next/link'

interface DashboardStats {
  revenue: { today: number; week: number; month: number; year: number }
  orders: { today: number; pending: number; processing: number; total: number }
  products: { total: number; active: number; lowStock: number; outOfStock: number }
  customers: { total: number; new: number }
  recentOrders: Array<{
    orderNumber: string; id: string; user: { name: string }
    grandTotal: number; fulfillmentStatus: string; createdAt: string
  }>
  topProducts: Array<{ title: string; salesCount: number; price: number; images: string[] }>
}

const STATUS_COLORS: Record<string, string> = {
  UNFULFILLED: '#FFB800', PROCESSING: '#2E86DE', SHIPPED: '#6C47FF',
  DELIVERED: '#00C9A7', CANCELLED: '#FF5A4E',
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [period, setPeriod] = useState<'today' | 'week' | 'month' | 'year'>('today')

  useEffect(() => {
    // In production, fetch from /api/admin/dashboard
    // Mocked for demonstration
    setStats({
      revenue: { today: 84320, week: 412500, month: 1840000, year: 18400000 },
      orders: { today: 127, pending: 34, processing: 28, total: 8420 },
      products: { total: 4218, active: 4102, lowStock: 12, outOfStock: 4 },
      customers: { total: 12840, new: 23 },
      recentOrders: [
        { id: '1', orderNumber: 'EK-2024-08420', user: { name: 'Priya Sharma' }, grandTotal: 1840, fulfillmentStatus: 'SHIPPED', createdAt: new Date().toISOString() },
        { id: '2', orderNumber: 'EK-2024-08419', user: { name: 'Rahul Mehta' }, grandTotal: 4299, fulfillmentStatus: 'PROCESSING', createdAt: new Date().toISOString() },
        { id: '3', orderNumber: 'EK-2024-08418', user: { name: 'Anita Kumar' }, grandTotal: 720, fulfillmentStatus: 'UNFULFILLED', createdAt: new Date().toISOString() },
        { id: '4', orderNumber: 'EK-2024-08417', user: { name: 'Suresh Patel' }, grandTotal: 2150, fulfillmentStatus: 'DELIVERED', createdAt: new Date().toISOString() },
        { id: '5', orderNumber: 'EK-2024-08416', user: { name: 'Meena Das' }, grandTotal: 899, fulfillmentStatus: 'SHIPPED', createdAt: new Date().toISOString() },
      ],
      topProducts: [
        { title: 'Premium Wireless Earbuds', salesCount: 342, price: 1299, images: [] },
        { title: 'Cotton Kurta Set — Women', salesCount: 287, price: 899, images: [] },
        { title: 'Stainless Steel Water Bottle', salesCount: 241, price: 499, images: [] },
        { title: 'Men\'s Running Shoes', salesCount: 198, price: 2499, images: [] },
        { title: 'Skincare Combo Kit', salesCount: 176, price: 1599, images: [] },
      ],
    })
  }, [])

  const s: Record<string, React.CSSProperties> = {
    page: { padding: 28, fontFamily: 'system-ui, sans-serif', minHeight: '100vh', color: '#1a1a1a' },
    header: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
    h1: { fontSize: 24, fontWeight: 700, letterSpacing: -0.5 },
    card: { background: '#fff', border: '1px solid #e0dfdb', borderRadius: 12, padding: '18px 20px' },
    metric: { fontSize: 28, fontWeight: 700, letterSpacing: -1 },
    label: { fontSize: 11, color: '#888', marginTop: 3, textTransform: 'uppercase' as const, letterSpacing: 0.5 },
    sectionTitle: { fontSize: 14, fontWeight: 700, marginBottom: 14, letterSpacing: -0.3 },
    th: { padding: '9px 12px', textAlign: 'left' as const, fontWeight: 600, fontSize: 11, color: '#888', borderBottom: '1px solid #e0dfdb' },
    td: { padding: '11px 12px', fontSize: 13, borderBottom: '1px solid #f0efeb', verticalAlign: 'middle' as const },
    badge: { fontSize: 10, padding: '3px 8px', borderRadius: 10, fontWeight: 600 },
    periodBtn: { padding: '6px 14px', borderRadius: 20, border: '1px solid #ddd', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' },
    quickBtn: { display: 'block', padding: '10px 14px', borderRadius: 8, textDecoration: 'none', fontSize: 13, fontWeight: 500, textAlign: 'center' as const, transition: 'opacity .15s' },
  }

  if (!stats) return <div style={{ padding: 40, textAlign: 'center', color: '#888' }}>Loading dashboard...</div>

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>Dashboard</h1>
          <div style={{ fontSize: 13, color: '#888', marginTop: 3 }}>
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {(['today', 'week', 'month', 'year'] as const).map(p => (
            <button key={p} onClick={() => setPeriod(p)}
              style={{ ...s.periodBtn, background: period === p ? '#6C47FF' : '#fff', color: period === p ? '#fff' : '#444', borderColor: period === p ? '#6C47FF' : '#ddd' }}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Metrics */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px,1fr))', gap: 14, marginBottom: 24 }}>
        <div style={{ ...s.card, borderLeft: '3px solid #6C47FF' }}>
          <div style={{ ...s.metric, color: '#6C47FF' }}>₹{(stats.revenue[period] / 1000).toFixed(1)}K</div>
          <div style={s.label}>Revenue ({period})</div>
          <div style={{ fontSize: 11, color: '#00C9A7', marginTop: 6 }}>↑ 18% vs last period</div>
        </div>
        <div style={{ ...s.card, borderLeft: '3px solid #00C9A7' }}>
          <div style={{ ...s.metric, color: '#00C9A7' }}>{stats.orders[period === 'today' ? 'today' : 'total']}</div>
          <div style={s.label}>Orders ({period})</div>
          <div style={{ fontSize: 11, color: '#00C9A7', marginTop: 6 }}>↑ 12% vs last period</div>
        </div>
        <div style={{ ...s.card, borderLeft: '3px solid #FFB800' }}>
          <div style={{ ...s.metric, color: '#FFB800' }}>{stats.orders.pending}</div>
          <div style={s.label}>Pending Orders</div>
          <div style={{ fontSize: 11, color: '#FF5A4E', marginTop: 6 }}>Action required</div>
        </div>
        <div style={{ ...s.card, borderLeft: '3px solid #FF5A4E' }}>
          <div style={{ ...s.metric, color: '#FF5A4E' }}>{stats.products.lowStock}</div>
          <div style={s.label}>Low Stock Alerts</div>
          <div style={{ fontSize: 11, color: '#FF5A4E', marginTop: 6 }}>{stats.products.outOfStock} out of stock</div>
        </div>
        <div style={{ ...s.card, borderLeft: '3px solid #2E86DE' }}>
          <div style={{ ...s.metric, color: '#2E86DE' }}>{stats.customers.new}</div>
          <div style={s.label}>New Customers (today)</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 6 }}>{stats.customers.total.toLocaleString('en-IN')} total</div>
        </div>
        <div style={s.card}>
          <div style={{ ...s.metric }}>{stats.products.active.toLocaleString()}</div>
          <div style={s.label}>Active Products</div>
          <div style={{ fontSize: 11, color: '#888', marginTop: 6 }}>{stats.products.total.toLocaleString()} total</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 16, marginBottom: 20 }}>
        {/* Recent Orders */}
        <div style={s.card}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
            <div style={s.sectionTitle}>Recent Orders</div>
            <Link href="/admin/orders" style={{ fontSize: 12, color: '#6C47FF', textDecoration: 'none' }}>View all →</Link>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={s.th}>Order</th>
                <th style={s.th}>Customer</th>
                <th style={s.th}>Amount</th>
                <th style={s.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentOrders.map(order => (
                <tr key={order.id}>
                  <td style={s.td}>
                    <Link href={`/admin/orders`} style={{ color: '#6C47FF', fontWeight: 600, fontSize: 13, textDecoration: 'none' }}>
                      #{order.orderNumber}
                    </Link>
                  </td>
                  <td style={{ ...s.td, fontWeight: 500 }}>{order.user?.name}</td>
                  <td style={{ ...s.td, fontWeight: 700 }}>₹{Number(order.grandTotal).toLocaleString('en-IN')}</td>
                  <td style={s.td}>
                    <span style={{ ...s.badge, background: `${STATUS_COLORS[order.fulfillmentStatus]}20`, color: STATUS_COLORS[order.fulfillmentStatus] ?? '#666' }}>
                      {order.fulfillmentStatus?.replace(/_/g, ' ')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Right Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {/* Quick Actions */}
          <div style={s.card}>
            <div style={s.sectionTitle}>Quick Actions</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <Link href="/admin/products" style={{ ...s.quickBtn, background: '#6C47FF18', color: '#6C47FF' }}>
                + Add New Product
              </Link>
              <Link href="/admin/categories" style={{ ...s.quickBtn, background: '#00C9A718', color: '#007A65' }}>
                🗂 Manage Categories
              </Link>
              <Link href="/admin/orders?status=UNFULFILLED" style={{ ...s.quickBtn, background: '#FFB80018', color: '#8A6A00' }}>
                📦 Process Pending Orders ({stats.orders.pending})
              </Link>
              <Link href="/admin/inventory" style={{ ...s.quickBtn, background: '#FF5A4E18', color: '#C0392B' }}>
                ⚠️ Fix Low Stock ({stats.products.lowStock})
              </Link>
              <Link href="/admin/gst" style={{ ...s.quickBtn, background: '#2E86DE18', color: '#1A5FA8' }}>
                🧾 Export GST Report
              </Link>
            </div>
          </div>

          {/* Top Products */}
          <div style={s.card}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <div style={s.sectionTitle}>Top Selling</div>
              <Link href="/admin/products" style={{ fontSize: 12, color: '#6C47FF', textDecoration: 'none' }}>View all →</Link>
            </div>
            {stats.topProducts.map((p, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '7px 0', borderBottom: i < 4 ? '1px solid #f0efeb' : 'none' }}>
                <div style={{ width: 22, height: 22, background: i === 0 ? '#FFB80020' : '#f0efeb', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: i === 0 ? '#8A6A00' : '#888' }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.3 }}>{p.title}</div>
                  <div style={{ fontSize: 11, color: '#888' }}>{p.salesCount} sold · ₹{Number(p.price).toLocaleString('en-IN')}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Revenue Bars */}
      <div style={s.card}>
        <div style={s.sectionTitle}>Revenue by Category</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: 12 }}>
          {[
            { name: 'Fashion', pct: 28, color: '#6C47FF', value: '₹5.2L' },
            { name: 'Electronics', pct: 22, color: '#2E86DE', value: '₹4.0L' },
            { name: 'Mobile Accessories', pct: 18, color: '#00C9A7', value: '₹3.3L' },
            { name: 'Home & Furniture', pct: 12, color: '#FFB800', value: '₹2.2L' },
            { name: 'Beauty & Care', pct: 10, color: '#FF5A4E', value: '₹1.8L' },
            { name: 'Others', pct: 10, color: '#888', value: '₹1.8L' },
          ].map(cat => (
            <div key={cat.name}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 5 }}>
                <span style={{ fontWeight: 500 }}>{cat.name}</span>
                <span style={{ color: '#888' }}>{cat.value}</span>
              </div>
              <div style={{ height: 6, background: '#f0efeb', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${cat.pct}%`, background: cat.color, borderRadius: 4 }} />
              </div>
              <div style={{ fontSize: 11, color: '#888', marginTop: 3 }}>{cat.pct}%</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
