'use client'
// src/components/store/AuthModal.tsx
import { useState, useEffect, useRef } from 'react'
import { useAuth } from '@/store'

type Step = 'phone' | 'otp' | 'name'

export default function AuthModal() {
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState(['', '', '', '', '', ''])
  const [name, setName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [timer, setTimer] = useState(0)
  const otpRefs = useRef<(HTMLInputElement | null)[]>([])
  const auth = useAuth()

  useEffect(() => {
    const handler = () => setOpen(true)
    document.addEventListener('openAuthModal', handler)
    return () => document.removeEventListener('openAuthModal', handler)
  }, [])

  useEffect(() => {
    if (timer > 0) {
      const t = setTimeout(() => setTimer(t => t - 1), 1000)
      return () => clearTimeout(t)
    }
  }, [timer])

  function close() {
    setOpen(false)
    setStep('phone')
    setPhone('')
    setOtp(['', '', '', '', '', ''])
    setName('')
    setError('')
  }

  async function sendOTP() {
    if (!/^[6-9]\d{9}$/.test(phone)) { setError('Enter a valid 10-digit mobile number'); return }
    setLoading(true); setError('')
    try {
      const res = await fetch('/api/auth/otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, action: 'login' }),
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
      if (data.success) {
        auth.setUser(data.user, data.token)
        if (!data.user.name) setStep('name')
        else close()
      } else {
        setError(data.error ?? 'Invalid OTP')
        setOtp(['', '', '', '', '', ''])
        otpRefs.current[0]?.focus()
      }
    } catch { setError('Network error') }
    setLoading(false)
  }

  async function saveName() {
    if (!name.trim()) { setError('Please enter your name'); return }
    setLoading(true)
    try {
      await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${auth.token}` },
        body: JSON.stringify({ name: name.trim() }),
      })
      if (auth.user) auth.setUser({ ...auth.user, name: name.trim() }, auth.token!)
      close()
    } catch { setError('Failed to save name') }
    setLoading(false)
  }

  if (!open) return null

  const s: Record<string, React.CSSProperties> = {
    overlay: { position: 'fixed', inset: 0, background: 'rgba(0,0,0,.5)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, backdropFilter: 'blur(4px)' },
    modal: { background: '#fff', borderRadius: 16, width: '100%', maxWidth: 400, overflow: 'hidden', animation: 'slideUp .3s ease' },
    head: { background: 'linear-gradient(135deg, #6C47FF, #2E86DE)', padding: '28px 28px 24px', textAlign: 'center' },
    body: { padding: 28 },
    input: { width: '100%', padding: '12px 14px', borderRadius: 10, border: '1.5px solid #e0dfdb', fontSize: 15, fontFamily: 'inherit', outline: 'none', transition: 'border-color .15s' },
    btn: { width: '100%', padding: '13px', borderRadius: 10, border: 'none', background: '#6C47FF', color: '#fff', fontSize: 15, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', transition: 'opacity .15s' },
    error: { background: '#FF5A4E18', color: '#C0392B', borderRadius: 8, padding: '10px 14px', fontSize: 13, marginBottom: 14 },
    otpWrap: { display: 'flex', gap: 8, justifyContent: 'center', marginBottom: 20 },
    otpInput: { width: 44, height: 52, textAlign: 'center', fontSize: 22, fontWeight: 700, borderRadius: 10, border: '1.5px solid #e0dfdb', outline: 'none', fontFamily: 'inherit', transition: 'border-color .15s' },
  }

  return (
    <div style={s.overlay} onClick={e => e.target === e.currentTarget && close()}>
      <div style={s.modal}>
        <div style={s.head}>
          <div style={{ fontSize: 32, marginBottom: 8 }}>
            {step === 'phone' ? '👋' : step === 'otp' ? '🔐' : '😊'}
          </div>
          <div style={{ fontSize: 20, fontWeight: 800, color: '#fff' }}>
            {step === 'phone' ? 'Login / Sign Up' : step === 'otp' ? 'Verify OTP' : 'Your Name'}
          </div>
          <div style={{ fontSize: 13, color: 'rgba(255,255,255,.8)', marginTop: 4 }}>
            {step === 'phone' ? 'Enter your mobile number to continue'
              : step === 'otp' ? `OTP sent to +91 ${phone}`
              : 'Tell us what to call you'}
          </div>
        </div>

        <div style={s.body}>
          {error && <div style={s.error}>⚠️ {error}</div>}

          {step === 'phone' && (
            <>
              <div style={{ position: 'relative', marginBottom: 14 }}>
                <span style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', fontSize: 14, color: '#888', fontWeight: 600 }}>+91</span>
                <input
                  style={{ ...s.input, paddingLeft: 46 }}
                  type="tel" maxLength={10} placeholder="10-digit mobile number"
                  value={phone} onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                  onKeyDown={e => e.key === 'Enter' && sendOTP()}
                  onFocus={e => { (e.target as HTMLInputElement).style.borderColor = '#6C47FF' }}
                  onBlur={e => { (e.target as HTMLInputElement).style.borderColor = '#e0dfdb' }}
                  autoFocus
                />
              </div>
              <button style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} onClick={sendOTP} disabled={loading}>
                {loading ? 'Sending OTP...' : 'Send OTP →'}
              </button>
              <div style={{ textAlign: 'center', fontSize: 11, color: '#aaa', marginTop: 14 }}>
                By continuing, you agree to our Terms & Privacy Policy
              </div>
            </>
          )}

          {step === 'otp' && (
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
                {loading ? 'Verifying...' : 'Verify OTP'}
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

          {step === 'name' && (
            <>
              <input
                style={{ ...s.input, marginBottom: 14 }}
                placeholder="Your full name"
                value={name} onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && saveName()}
                onFocus={e => { (e.target as HTMLInputElement).style.borderColor = '#6C47FF' }}
                onBlur={e => { (e.target as HTMLInputElement).style.borderColor = '#e0dfdb' }}
                autoFocus
              />
              <button style={{ ...s.btn, opacity: loading ? 0.7 : 1 }} onClick={saveName} disabled={loading}>
                {loading ? 'Saving...' : 'Continue Shopping 🛒'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
