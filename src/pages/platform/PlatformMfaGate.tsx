import { useEffect, useState, type ReactNode } from 'react'
import { apiGet, apiPost } from '../../lib/api'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../auth/AuthContext'

type Factor = { id: string; status: string; factor_type?: string }

export function PlatformMfaGate({ children }: { children: ReactNode }) {
  const { admin, adminToken, refreshAdminProfile } = useAuth()
  const [status, setStatus] = useState<'loading' | 'ready' | 'enroll' | 'challenge' | 'error'>('loading')
  const [factorId, setFactorId] = useState<string | null>(null)
  const [qr, setQr] = useState<string | null>(null)
  const [secret, setSecret] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!adminToken || !admin?.is_super_admin) {
        setStatus('ready')
        return
      }
      try {
        const mfa = await apiGet<{ required: boolean; verified: boolean }>('/api/platform/mfa/status', adminToken)
        if (!mfa.required || mfa.verified || admin.aal === 'aal2') {
          if (!cancelled) setStatus('ready')
          return
        }
        if (!supabase) {
          if (!cancelled) {
            setStatus('error')
            setMessage('Authenticator setup requires Supabase Auth.')
          }
          return
        }
        const listed = await supabase.auth.mfa.listFactors()
        const totp = (listed.data?.totp ?? []) as Factor[]
        const verified = totp.find(f => f.status === 'verified')
        if (verified) {
          if (!cancelled) {
            setFactorId(verified.id)
            setStatus('challenge')
          }
          return
        }
        const enrolled = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Attivro platform' })
        if (enrolled.error || !enrolled.data) throw new Error(enrolled.error?.message ?? 'Could not start authenticator enrollment.')
        await apiPost('/api/platform/mfa/events', { action: 'enroll_started', factor_id: enrolled.data.id }, adminToken).catch(() => undefined)
        if (!cancelled) {
          setFactorId(enrolled.data.id)
          setQr(enrolled.data.totp.qr_code)
          setSecret(enrolled.data.totp.secret)
          setStatus('enroll')
        }
      } catch (err) {
        if (!cancelled) {
          setStatus('error')
          setMessage(err instanceof Error ? err.message : 'Could not verify authenticator status.')
        }
      }
    })()
    return () => { cancelled = true }
  }, [admin?.aal, admin?.is_super_admin, adminToken])

  async function verify() {
    if (!supabase || !factorId || !adminToken) return
    setMessage('')
    const challenge = await supabase.auth.mfa.challenge({ factorId })
    if (challenge.error || !challenge.data) {
      setMessage(challenge.error?.message ?? 'Could not start the authenticator challenge.')
      return
    }
    const verified = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.data.id,
      code: code.trim(),
    })
    if (verified.error) {
      setMessage(verified.error.message)
      return
    }
    await apiPost('/api/platform/mfa/events', {
      action: status === 'enroll' ? 'enroll_verified' : 'challenge_verified',
      factor_id: factorId,
    }, adminToken).catch(() => undefined)
    await refreshAdminProfile()
    setStatus('ready')
  }

  if (status === 'ready') return <>{children}</>
  if (status === 'loading') return <p role="status">Checking authenticator…</p>
  return (
    <div className="panel glass-card" style={{ maxWidth: 420, margin: '48px auto', padding: 24 }}>
      <h1>Platform authenticator</h1>
      <p>Platform Super Admin access requires a verified authenticator app.</p>
      {qr && <img src={qr} alt="Authenticator QR code" style={{ width: 180, height: 180 }} />}
      {secret && <p>Setup key: <code>{secret}</code></p>}
      <label htmlFor="platform-mfa-code">Authenticator code</label>
      <input id="platform-mfa-code" value={code} onChange={e => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" />
      <button type="button" className="btn btn--primary" onClick={() => void verify()}>Verify</button>
      {message && <p role="alert">{message}</p>}
      {status === 'error' && <p role="alert">{message}</p>}
    </div>
  )
}
