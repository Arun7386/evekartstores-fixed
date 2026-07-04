'use client'
// src/app/admin/login/page.tsx
import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAdminAuth } from '@/lib/utils/admin-auth'

type Step = 'phone' | 'otp'

export default function AdminLoginPage() {
  const router = useRouter()
  const setAdminSession = useAdminAuth(s => s.setAdminSession)
  const adminUser = useAdminAuth(s => s.adminUser)

  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [timer, setTimer] = useState(0)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])

  // Already logged in as admin? Skip straight to dashboard.
  useEffect(() => {
    if (adminUser) router.replace('/admin/dashboard')
  }, [adminUser, router])

  useEffect(() => {
    if (timer > 0) {
      const t = setTimeout(() => setTimer(t => t - 1), 1000)
      return () => clearTimeout(t)
    }
  }, [timer])

  async function sendOTP() {
    if (!/^[6-9]\d{9}$/.test(phone)) { setError('Enter a valid 10-digit mobile number'); return }
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, action: 'admin-login' }),
      })
      const data = await res.json()
      if (data.success) { setStep('otp'); setTimer(30); setTimeout(() => otpRefs.current[0]?.focus(), 100) }
      else setError(data.error ?? 'Failed to send OTP')
    } catch { setError('Network error. Please try again.') }
    setLoading(false)
  }

  function handleOtpChange(index: number, value: string) {
    if (!/^\d*$/.test(value)) return
    const newOtp = [...otp]
    newOtp[index] = value.slice(-1)
    setOtp(newOtp)
    if (value && index < 5) otpRefs.current[index + 1]?.focus()
    if (newOtp.every(d => d !== '')) verifyOTP(newOtp.join(''))
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !otp[index] && index > 0) otpRefs.current[index - 1]?.focus()
  }

  async function verifyOTP(code?: string) {
    const otpCode = code ?? otp.join('')
    if (otpCode.length !== 6) { setError('Enter all 6 digits'); return }
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/auth/otp', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, otp: otpCode }),
      })
      const data = await res.json()
      if (!data.success) {
        setError(data.error ?? 'Invalid OTP')
        setOtp(['', '', '', '', '', ''])
        otpRefs.current[0]?.focus()
        setLoading(false)
        return
      }

      const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN', 'MANAGER', 'CATALOG_MANAGER', 'SUPPORT_AGENT', 'FINANCE', 'VENDOR_MANAGER']
      if (!ADMIN_ROLES.includes(data.user.role)) {
        // Defense in depth — the OTP send step already blocks non-admin numbers,
        // but role could theoretically change between send and verify, so check again.
        setError('This account does not have admin access.')
        setLoading(false)
        return
      }

      setAdminSession(
        { id: data.user.id, name: data.user.name ?? 'Admin', phone: data.user.phone, role: data.user.role },
        data.token
      )
      router.push('/admin/dashboard')
    } catch { setError('Network error') }
    setLoading(false)
  }

  const s: Record<string, React.CSSProperties> = {
    page: { minHeight: '100vh', background: '#1a1a2e', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'system-ui, sans-serif', padding: 20 },
    card: { background: '#fff', borderRadius: 16, width: '100%', maxWidth: 400, overflow: 'hidden' },
    head: { background: 'linear-gradient(135deg, #6C47FF, #2E86DE)', padding: '28px 28px 24px', textAlign: 'center' },
    body: { padding: 28 },
    input: { width: '100%', padding: '12px 14px', borderRadius: 10, border: '1.5px solid #e0dfdb', fontSize: 15, fontFamily: 'inherit', outline: 'none' },
    btn: { width: '100%', padding: '13px', borderRadius: 10, border: 'none', background: '#6C47FF', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' },
    error: { background: '#FF5A4E18', color: '#C0392B', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 14 },
    otpWrap: { display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 20 },
    otpInput: { width: 44, height: 52, textAlign: 'center', fontSize: 22, fontWeight: 700, borderRadius: 10, border: '1.5px solid #e0dfdb', outline: 'none', fontFamily: 'inherit' },
  }

  return (
    <div style={s.page}>
      <div style={s.card}>
        <div style={s.head}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>🔐</div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>EveKart Admin</div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,.8)', marginTop: 4 }}>
            {step === 'phone' ? 'Staff login — OTP required' : `OTP sent to +91 ${phone}`}
          </div>
        </div>
        <div style={s.body}>
          {error && <div style={s.error}>⚠️ {error}</div>}

          {step === 'phone' ? (
            <>
              <div style={{ position: 'relative', marginBottom: 14 }}>
                <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 14, color: '#888', fontWeight: 600 }}>+91</span>
                <input
                  style={{ ...s.input, paddingLeft: 46 }}
                  type="tel" maxLength={10} placeholder="Registered staff mobile number"
                  value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={e => e.key === 'Enter' && sendOTP()}
                  autoFocus
                />
              </div>
              <button style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} onClick={sendOTP} disabled={loading}>
                {loading ? 'Sending OTP...' : 'Send OTP →'}
              </button>
              <div style={{ textAlign: 'center', fontSize: 11, color: '#aaa', marginTop: 14 }}>
                Only registered staff accounts can sign in here.
              </div>
            </>
          ) : (
            <>
              <div style={s.otpWrap}>
                {otp.map((d, i) => (
                  <input
                    key={i}
                    ref={el => { otpRefs.current[i] = el }}
                    style={{ ...s.otpInput, borderColor: d ? '#6C47FF' : '#e0dfdb' }}
                    type="tel" maxLength={1} value={d}
                    onChange={e => handleOtpChange(i, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(i, e)}
                  />
                ))}
              </div>
              <button style={{ ...s.btn, marginBottom: 12, opacity: loading ? 0.7 : 1 }} onClick={() => verifyOTP()} disabled={loading}>
                {loading ? 'Verifying...' : 'Verify & Sign In'}
              </button>
              <div style={{ textAlign: 'center', fontSize: 13 }}>
                {timer > 0 ? (
                  <span style={{ color: '#888' }}>Resend OTP in {timer}s</span>
                ) : (
                  <button onClick={() => { setOtp(['', '', '', '', '', '']); sendOTP() }}
                    style={{ background: 'none', border: 'none', color: '#6C47FF', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 600 }}>
                    Resend OTP
                  </button>
                )}
              </div>
              <button onClick={() => setStep('phone')} style={{ display: 'block', margin: '12px auto 0', background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: 13, fontFamily: 'inherit' }}>
                ← Change number
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
