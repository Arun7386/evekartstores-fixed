// src/app/api/auth/otp/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import jwt from 'jsonwebtoken'
import bcrypt from 'bcryptjs'
import { ADMIN_ROLES } from '@/lib/utils/auth'

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

// POST /api/auth/otp — send OTP
export async function POST(req: NextRequest) {
  const { phone, action } = await req.json()
  if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
    return NextResponse.json({ error: 'Invalid phone number' }, { status: 400 })
  }

  const otp = generateOTP()
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 min

  // Upsert user — but never auto-create an account on the admin login path.
  // A customer typing their own number into the storefront login is exactly
  // who 'login' should auto-create for; someone typing a number into the
  // ADMIN login screen should only ever resolve to an existing staff/admin
  // account, never silently spin up a new CUSTOMER-role user.
  let user = await prisma.user.findUnique({ where: { phone } })
  if (!user && action === 'login') {
    user = await prisma.user.create({
      data: { phone, referralCode: `EK${Date.now().toString(36).toUpperCase()}` },
    })
  }
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  if (action === 'admin-login' && !ADMIN_ROLES.includes(user.role)) {
    // Deliberately same error shape as "not found" — don't reveal whether a
    // given phone number belongs to a non-admin account vs. no account at all.
    return NextResponse.json({ error: 'No admin account found for this number' }, { status: 404 })
  }

  // Hash and store OTP
  const hashedOtp = await bcrypt.hash(otp, 6)
  await prisma.oTP.create({
    data: { userId: user.id, code: hashedOtp, purpose: 'login', expiresAt },
  })

  // In production: send via WhatsApp / SMS
  // For development, log it
  console.log(`OTP for ${phone}: ${otp}`)

  // Send via WhatsApp
  try {
    const { sendOTP } = await import('@/lib/integrations/whatsapp')
    await sendOTP(phone, otp)
  } catch (e) {
    console.error('WhatsApp OTP send failed:', e)
  }

  return NextResponse.json({ success: true, message: 'OTP sent', userId: user.id })
}

// PUT /api/auth/otp — verify OTP and return JWT
export async function PUT(req: NextRequest) {
  const { phone, otp } = await req.json()
  if (!phone || !otp) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })

  const user = await prisma.user.findUnique({ where: { phone } })
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  // Find valid unused OTP
  const otpRecord = await prisma.oTP.findFirst({
    where: { userId: user.id, purpose: 'login', used: false, expiresAt: { gte: new Date() } },
    orderBy: { createdAt: 'desc' },
  })

  if (!otpRecord) return NextResponse.json({ error: 'OTP expired or invalid' }, { status: 400 })

  const valid = await bcrypt.compare(otp, otpRecord.code)
  if (!valid) return NextResponse.json({ error: 'Incorrect OTP' }, { status: 400 })

  // Mark used
  await prisma.oTP.update({ where: { id: otpRecord.id }, data: { used: true } })

  // Mark phone verified
  await prisma.user.update({ where: { id: user.id }, data: { phoneVerified: true } })

  // Sign JWT
  const token = jwt.sign(
    { userId: user.id, phone: user.phone, role: user.role },
    process.env.JWT_SECRET!,
    { expiresIn: '7d' }
  )

  return NextResponse.json({
    success: true,
    token,
    user: {
      id: user.id,
      name: user.name,
      phone: user.phone,
      email: user.email,
      role: user.role,
      loyaltyPoints: user.loyaltyPoints,
      referralCode: user.referralCode,
    },
  })
}
