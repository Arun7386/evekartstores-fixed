'use client'

import Link from 'next/link'

interface CategoryCardProps {
  icon: string
  name: string
  slug: string
  color: string
}

export default function CategoryCard({ icon, name, slug, color }: CategoryCardProps) {
  return (
    <Link
      href={`/category/${slug}`}
      style={{
        display: 'block', background: '#fff', border: '1px solid #e0dfdb',
        borderRadius: 12, padding: '18px 12px', textAlign: 'center',
        textDecoration: 'none', color: '#1a1a1a', transition: 'all .2s',
      }}
      onMouseEnter={e => {
        (e.currentTarget as HTMLElement).style.borderColor = color
        ;(e.currentTarget as HTMLElement).style.transform = 'translateY(-3px)'
      }}
      onMouseLeave={e => {
        (e.currentTarget as HTMLElement).style.borderColor = '#e0dfdb'
        ;(e.currentTarget as HTMLElement).style.transform = 'none'
      }}
    >
      <div style={{ fontSize: 32, marginBottom: 8 }}>{icon}</div>
      <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.3 }}>{name}</div>
    </Link>
  )
}
