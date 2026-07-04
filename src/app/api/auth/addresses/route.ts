// src/app/api/auth/addresses/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { verifyToken } from '@/lib/utils/auth'

// GET — list saved addresses for logged-in user
export async function GET(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const addresses = await prisma.address.findMany({
    where: { userId: user.userId },
    orderBy: { isDefault: 'desc' },
  })
  return NextResponse.json({ addresses })
}

// POST — save a new address
export async function POST(req: NextRequest) {
  const user = verifyToken(req)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const data = await req.json()
  if (!data.name || !data.phone || !data.line1 || !data.city || !data.state || !data.pincode) {
    return NextResponse.json({ error: 'Missing required address fields' }, { status: 400 })
  }

  // If this is the first address, mark as default
  const existingCount = await prisma.address.count({ where: { userId: user.userId } })

  const address = await prisma.address.create({
    data: {
      userId: user.userId,
      name: data.name,
      phone: data.phone,
      line1: data.line1,
      line2: data.line2 ?? null,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      country: data.country ?? 'India',
      isDefault: existingCount === 0,
    },
  })

  return NextResponse.json({ success: true, address })
}
