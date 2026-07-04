// src/app/api/admin/ai/generate-description/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { generateProductDescription } from '@/lib/ai/description-generator'
import { verifyToken, ADMIN_ROLES } from '@/lib/utils/auth'

export async function POST(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden — admin access required' }, { status: 403 })

  try {
    const body = await req.json()
    const { title, category, collection, keyAttributes, priceRange, imageBase64, language } = body

    if (!title || !category) {
      return NextResponse.json({ error: 'title and category are required' }, { status: 400 })
    }

    const result = await generateProductDescription({
      title, category, collection,
      keyAttributes: Array.isArray(keyAttributes) ? keyAttributes : undefined,
      priceRange, imageBase64, language,
    })

    return NextResponse.json({ success: true, ...result })
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to generate description'
    console.error('AI description generation error:', message)
    // Surface the actual error to the admin UI (e.g. "API key not configured") rather than
    // a generic 500 — this is an internal admin tool, not public-facing, so detail is safe.
    return NextResponse.json({ error: message }, { status: 502 })
  }
}
