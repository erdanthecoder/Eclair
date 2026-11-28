import { useEffect, useState, type FormEvent } from 'react'
import { ShieldCheck } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Logo } from '../components/Logo'

export default function MfaChallenge() {
  const { recheckMfa } = useAuth()
  const [factorId, setFactorId] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    supabase.auth.mfa.listFactors().then(({ data }) => setFactorId(data?.totp.find(f => f.status === 'verified')?.id ?? null))
  }, [])

  async function verify(e: FormEvent) {
    e.preventDefault(); if (!factorId) return
    setBusy(true); setErr('')
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.trim() })
    if (error) setErr(errMsg(error)); else await recheckMfa()
    setBusy(false)
  }

  return (
    <div className="center-screen" style={{ padding: 16 }}>
      <form className="card stack page-in" style={{ maxWidth: 380, width: '100%', textAlign: 'center' }} onSubmit={verify}>
        <div style={{ margin: '0 auto' }}><Logo size={48} /></div>
        <h2><ShieldCheck size={20} style={{ verticalAlign: -3 }} /> Two-step verification</h2>
        <p className="muted">Enter the 6-digit code from your authenticator app.</p>
        <input className="input mono" style={{ textAlign: 'center', fontSize: '1.4rem', letterSpacing: '.4em' }} inputMode="numeric"
          autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} autoFocus />
        {err && <div className="chip danger">{err}</div>}
        <button className="btn primary block" disabled={busy || code.length !== 6}>Verify</button>
        <button type="button" className="btn ghost block" onClick={() => supabase.auth.signOut()}>Sign out</button>
      </form>
    </div>
  )
}
