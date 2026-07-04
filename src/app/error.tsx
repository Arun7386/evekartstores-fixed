'use client'
// src/app/error.tsx
// Shown when an unhandled error occurs in the React tree below the root layout.
// "use client" is required by Next.js for error boundaries.
import { useEffect } from 'react'
import Link from 'next/link'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Log to Sentry in production
    console.error('Unhandled error:', error)
  }, [error])

  return (
    <html>
      <body>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif', background: '#f7f7f5', padding: 24 }}>
          <div style={{ textAlign: 'center', maxWidth: 480 }}>
            <div style={{ fontSize: 56, marginBottom: 16 }}>⚠️</div>
            <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 8, color: '#1a1a1a' }}>Something went wrong</h1>
            <p style={{ fontSize: 14, color: '#888', marginBottom: 28, lineHeight: 1.7 }}>
              An unexpected error occurred. Our team has been notified. You can try again, or go back to the homepage.
            </p>
            {process.env.NODE_ENV === 'development' && (
              <div style={{ background: '#FF5A4E12', border: '1px solid #FF5A4E40', borderRadius: 8, padding: '12px 16px', marginBottom: 20, textAlign: 'left', fontSize: 12, color: '#C0392B', fontFamily: 'monospace', wordBreak: 'break-all' }}>
                {error.message}
                {error.digest && <div style={{ marginTop: 4, opacity: 0.7 }}>Digest: {error.digest}</div>}
              </div>
            )}
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button onClick={reset} style={{ padding: '10px 22px', borderRadius: 8, border: 'none', background: '#6C47FF', color: '#fff', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: 14 }}>
                Try Again
              </button>
              <Link href="/" style={{ padding: '10px 22px', borderRadius: 8, border: '1px solid #e0dfdb', background: '#fff', color: '#444', fontWeight: 600, textDecoration: 'none', fontSize: 14 }}>
                Go Home
              </Link>
            </div>
          </div>
        </div>
      </body>
    </html>
  )
}
