// src/lib/utils/auth.ts
import { NextRequest, NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'
import { UserRole } from '@prisma/client'

interface JWTPayload {
  userId: string
  phone: string
  role: UserRole
}

// Shared across every admin-only API route. Keep this list in sync with
// the UserRole enum in prisma/schema.prisma — VENDOR and AFFILIATE and
// CUSTOMER deliberately excluded, they have their own scoped dashboards.
export const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CATALOG_MANAGER', 'SUPPORT_AGENT', 'FINANCE', 'VENDOR_MANAGER'] as UserRole[]

export function verifyToken(req: NextRequest): JWTPayload | null {
  const authHeader = req.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) return null
  const token = authHeader.slice(7)
  try {
    return jwt.verify(token, process.env.JWT_SECRET!) as JWTPayload
  } catch {
    return null
  }
}

export function requireAuth(handler: (req: NextRequest, user: JWTPayload, params?: unknown) => Promise<NextResponse>) {
  return async (req: NextRequest, context?: { params?: unknown }) => {
    const user = verifyToken(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    return handler(req, user, context?.params)
  }
}

export function requireAdmin(handler: (req: NextRequest, user: JWTPayload, params?: unknown) => Promise<NextResponse>) {
  return async (req: NextRequest, context?: { params?: unknown }) => {
    const user = verifyToken(req)
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    if (!ADMIN_ROLES.includes(user.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    return handler(req, user, context?.params)
  }
}
