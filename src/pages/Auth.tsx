import { useState, type FormEvent } from 'react'
import { BadgeCheck, Brain, Layers, ShieldCheck } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { Brand } from '../components/Logo'
import { StudyScene } from '../components/Art'

type Mode = 'signin' | 'signup' | 'reset'
const APP_URL = window.location.origin + import.meta.env.BASE_URL

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/>
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/>
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/>
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/>
    </svg>
  )
}

export default function AuthPage() {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ t: string; err?: boolean } | null>(null)

  async function google() {
    setBusy(true); setMsg(null)
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: APP_URL } })
    if (error) { setMsg({ t: errMsg(error), err: true }); setBusy(false) }
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy(true); setMsg(null)
    try {
      if (mode === 'signup') {
        if (password.length < 10) throw new Error('Use at least 10 characters for your password.')
        const { data, error } = await supabase.auth.signUp({
          email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: APP_URL },
        })
        if (error) throw error
        if (!data.session) setMsg({ t: 'Check your inbox to confirm your email, then sign in.' })
      } else if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${APP_URL}settings?tab=security` })
        if (error) throw error
        setMsg({ t: 'If that email has an account, a reset link is on its way.' })
      }
    } catch (e) { setMsg({ t: errMsg(e), err: true }) }
    setBusy(false)
  }

  return (
    <div className="auth-wrap">
      <section className="auth-art">
        <div className="brand" style={{ marginBottom: 24 }}><Brand light /></div>
        <div>
          <h1>Stop rereading.<br /><em>Start</em> <span className="hl">understanding.</span></h1>
          <p>Verified explanations, quizzes and flashcards, plus a daily plan that knows what you're about to forget, what you're sure about but wrong, and when your exams are.</p>
          <StudyScene />
          <div className="feature-list">
            <div><BadgeCheck /><span><b>Teacher-verified resources.</b> Look for the blue check: real educators, reviewed content.</span></div>
            <div><Brain /><span><b>Catches misconceptions.</b> Say how sure you are, and we flag the answers you were sure about but got wrong.</span></div>
            <div><Layers /><span><b>Memory map.</b> See which subjects are fading, and fix them before the exam.</span></div>
            <div><ShieldCheck /><span><b>Focus & exam modes.</b> Timed papers, distraction-free sessions, 2FA security.</span></div>
          </div>
        </div>
        <div className="faint" style={{ color: 'rgba(255,255,255,.7)' }}>© {new Date().getFullYear()} RevisEdu</div>
      </section>
      <section className="auth-form">
        <div className="auth-box page-in">
          <h1 style={{ fontSize: '2.2rem' }}>{mode === 'signup' ? <>Create your <em>account</em></> : mode === 'signin' ? <>Welcome <em>back</em></> : <>Reset <em>password</em></>}</h1>
          <p className="muted">{mode === 'signup' ? 'Free for every student and teacher.' : mode === 'signin' ? 'Sign in to keep revising.' : 'We will email you a secure link.'}</p>

          {mode !== 'reset' && <>
            <button className="btn lg google-btn" onClick={google} disabled={busy}><GoogleG /> Continue with Google</button>
            <div className="divider">or with email</div>
          </>}

          <form className="stack" onSubmit={submit}>
            {mode === 'signup' && (
              <label className="field">Full name
                <input className="input" required maxLength={60} value={name} onChange={e => setName(e.target.value)} autoComplete="name" />
              </label>
            )}
            <label className="field">Email
              <input className="input" type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" />
            </label>
            {mode !== 'reset' && (
              <label className="field">Password
                <input className="input" type="password" required minLength={mode === 'signup' ? 10 : 6} value={password}
                  onChange={e => setPassword(e.target.value)} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
              </label>
            )}
            {msg && <div className={`chip ${msg.err ? 'danger' : 'success'}`} style={{ padding: '8px 12px', borderRadius: 12, fontSize: '.86rem' }}>{msg.t}</div>}
            <button className="btn primary lg block" disabled={busy}>
              {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'signin' ? 'Sign in' : 'Send reset link'}
            </button>
          </form>

          <div className="row between" style={{ marginTop: 16, fontSize: '.9rem' }}>
            {mode === 'signin'
              ? <><a href="#" onClick={e => { e.preventDefault(); setMode('signup') }}>Create an account</a><a href="#" onClick={e => { e.preventDefault(); setMode('reset') }}>Forgot password?</a></>
              : <a href="#" onClick={e => { e.preventDefault(); setMode('signin') }}>← Back to sign in</a>}
          </div>
        </div>
      </section>
    </div>
  )
}
