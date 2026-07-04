// src/app/loading.tsx
// Shown by Next.js automatically during server component data fetching
// (Suspense boundary at the layout level). Keeps the nav visible and
// shows a skeleton content area so the page doesn't flash blank.

export default function Loading() {
  return (
    <div style={{ fontFamily: 'system-ui, sans-serif' }}>
      {/* Nav skeleton */}
      <div style={{ height: 60, background: '#fff', borderBottom: '1px solid #e0dfdb', display: 'flex', alignItems: 'center', padding: '0 24px', gap: 16 }}>
        <div style={{ width: 100, height: 22, borderRadius: 6, background: '#f0efeb', animation: 'pulse 1.5s ease infinite' }} />
        <div style={{ flex: 1, maxWidth: 480, height: 36, borderRadius: 20, background: '#f0efeb', animation: 'pulse 1.5s ease infinite' }} />
        <div style={{ width: 80, height: 36, borderRadius: 8, background: '#f0efeb', animation: 'pulse 1.5s ease infinite' }} />
      </div>
      {/* Content skeleton */}
      <div style={{ maxWidth: 1200, margin: '32px auto', padding: '0 24px' }}>
        {/* Hero bar */}
        <div style={{ height: 180, borderRadius: 16, background: '#e8e7e3', marginBottom: 40, animation: 'pulse 1.5s ease infinite' }} />
        {/* Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 }}>
          {Array(8).fill(0).map((_, i) => (
            <div key={i} style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', border: '1px solid #e0dfdb' }}>
              <div style={{ aspectRatio: '1', background: '#f0efeb', animation: 'pulse 1.5s ease infinite' }} />
              <div style={{ padding: 14 }}>
                <div style={{ height: 13, background: '#f0efeb', borderRadius: 4, marginBottom: 8, animation: 'pulse 1.5s ease infinite' }} />
                <div style={{ height: 13, background: '#f0efeb', borderRadius: 4, width: '70%', marginBottom: 8, animation: 'pulse 1.5s ease infinite' }} />
                <div style={{ height: 18, background: '#f0efeb', borderRadius: 4, width: '45%', animation: 'pulse 1.5s ease infinite' }} />
              </div>
            </div>
          ))}
        </div>
      </div>
      <style>{`@keyframes pulse { 0%,100% { opacity:1 } 50% { opacity:.5 } }`}</style>
    </div>
  )
}
