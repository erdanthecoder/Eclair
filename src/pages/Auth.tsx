import { BASE } from '../lib/base'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight, Mail, Lock, User, Check } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { firebaseReady, googleIdTokenViaFirebase } from '../lib/firebase'
import { Brand } from '../components/Logo'
import { StudyScene } from '../components/Art'
import { startOneTap } from '../lib/onetap'

type Mode = 'signin' | 'signup' | 'reset'
const APP_URL = window.location.origin + BASE
const ROTATING = ['understanding.', 'remembering.', 'acing exams.', 'mastering it.']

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
function MicrosoftLogo() {
  return (
    <svg width="17" height="17" viewBox="0 0 23 23" aria-hidden>
      <path fill="#f25022" d="M1 1h10v10H1z" /><path fill="#7fba00" d="M12 1h10v10H12z" />
      <path fill="#00a4ef" d="M1 12h10v10H1z" /><path fill="#ffb900" d="M12 12h10v10H12z" />
    </svg>
  )
}

function strength(pw: string) {
  let s = 0
  if (pw.length >= 10) s++
  if (pw.length >= 14) s++
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
  if (/\d/.test(pw)) s++
  if (/[^A-Za-z0-9]/.test(pw)) s++
  return Math.min(4, s)
}

function Field({ icon: Icon, label, type = 'text', value, onChange, autoComplete, minLength, right }: {
  icon: typeof Mail; label: string; type?: string; value: string; onChange: (v: string) => void; autoComplete?: string; minLength?: number; right?: React.ReactNode
}) {
  return (
    <label className={`float-field ${value ? 'filled' : ''}`}>
      <Icon className="ff-icon" />
      <input type={type} value={value} required minLength={minLength} autoComplete={autoComplete} placeholder=" " onChange={e => onChange(e.target.value)} />
      <span className="ff-label">{label}</span>
      {right}
    </label>
  )
}

export default function AuthPage() {
  const [sp] = useSearchParams()
  const [mode, setMode] = useState<Mode>(sp.get('mode') === 'signup' ? 'signup' : 'signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState<'' | 'email' | 'google' | 'azure'>('')
  const [msg, setMsg] = useState<{ t: string; err?: boolean } | null>(null)
  const [providers, setProviders] = useState<{ google: boolean; azure: boolean }>({ google: firebaseReady, azure: false })
  const [word, setWord] = useState(0)
  const artRef = useRef<HTMLElement>(null)

  // Which social buttons to show: ask Supabase which providers are switched on.
  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } }).then(r => r.json())
      .then(s => setProviders({ google: firebaseReady || !!s?.external?.google, azure: !!s?.external?.azure }))
      .catch(() => { /* keep defaults */ })
  }, [])

  useEffect(() => { const t = setInterval(() => setWord(w => (w + 1) % ROTATING.length), 2600); return () => clearInterval(t) }, [])
  useEffect(() => { startOneTap() }, [])

  // gentle parallax on the illustration side
  useEffect(() => {
    const el = artRef.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      el.style.setProperty('--mx', String((e.clientX - r.left) / r.width - .5))
      el.style.setProperty('--my', String((e.clientY - r.top) / r.height - .5))
    }
    el.addEventListener('pointermove', onMove)
    return () => el.removeEventListener('pointermove', onMove)
  }, [])

  async function google() {
    setBusy('google'); setMsg(null)
    try {
      if (firebaseReady) {
        const token = await googleIdTokenViaFirebase()
        const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: APP_URL } })
        if (error) throw error
        return
      }
    } catch (e) {
      const m = errMsg(e)
      if (!/popup-closed|cancelled-popup/.test(m)) setMsg({ t: /unauthorized-domain/.test(m) ? 'This website address is not yet allowed in Firebase (Authentication → Settings → Authorized domains).' : m, err: true })
    }
    setBusy('')
  }

  async function microsoft() {
    setBusy('azure'); setMsg(null)
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'azure', options: { redirectTo: APP_URL, scopes: 'email openid profile' } })
    if (error) { setMsg({ t: errMsg(error), err: true }); setBusy('') }
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setBusy('email'); setMsg(null)
    try {
      if (mode === 'signup') {
        if (password.length < 10) throw new Error('Use at least 10 characters for your password.')
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name.trim() }, emailRedirectTo: APP_URL } })
        if (error) throw error
        if (!data.session) setMsg({ t: 'Almost there! Check your inbox and tap the confirmation link.' })
      } else if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${APP_URL}settings?tab=security` })
        if (error) throw error
        setMsg({ t: 'If that email has an account, a reset link is on its way.' })
      }
    } catch (e) { setMsg({ t: errMsg(e), err: true }) }
    setBusy('')
  }

  const st = strength(password)
  const social = providers.google || providers.azure

  return (
    <div className="auth2">
      <div className="aurora" aria-hidden><i /><i /><i /><i /></div>
      <div className="sparks" aria-hidden>
        {Array.from({ length: 18 }, (_, i) => <i key={i} style={{ ['--x' as string]: `${(i * 53) % 100}%`, ['--s' as string]: `${2 + (i % 4)}px`, ['--t' as string]: `${9 + (i * 7) % 11}s`, ['--dl' as string]: `${-(i * 1.7) % 12}s` }} />)}
      </div>

      <section className="auth2-art" ref={artRef}>
        <div className="row between a-in" style={{ ['--d' as string]: '0ms' }}>
          <Link to="/" className="brand" viewTransition><Brand light size={40} /></Link>
          <Link to="/" className="auth-home" viewTransition>← Home</Link>
        </div>
        <h1 className="auth2-title">
          <span className="a-word" style={{ ['--d' as string]: '80ms' }}>Stop</span>{' '}
          <span className="a-word" style={{ ['--d' as string]: '160ms' }}>rereading.</span><br />
          <em className="a-word" style={{ ['--d' as string]: '260ms' }}>Start</em>{' '}
          <span className="rotator" style={{ ['--d' as string]: '340ms' }}>
            {ROTATING.map((w, i) => <span key={w} className={`rot ${i === word ? 'on' : ''}`} aria-hidden={i !== word}>{w}</span>)}
          </span>
        </h1>
        <p className="a-in" style={{ ['--d' as string]: '480ms' }}>A daily plan that knows what you're about to forget, what you're sure about but wrong, and when your exams are.</p>
        <div className="auth2-scene a-in" style={{ ['--d' as string]: '600ms' }}><StudyScene /></div>
        <div className="auth2-proof a-in" style={{ ['--d' as string]: '760ms' }}>
          {['Teacher-verified resources', 'Misconception detector', 'Memory map', 'Exam & focus modes'].map(t => <span key={t}><Check size={14} /> {t}</span>)}
        </div>
      </section>

      <section className="auth2-side">
        <div className="auth2-card glow-border">
          {mode !== 'reset' && (
            <div className="seg" role="tablist">
              <span className="seg-pill" style={{ transform: `translateX(${mode === 'signin' ? 0 : 100}%)` }} />
              <button role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'on' : ''} onClick={() => { setMode('signin'); setMsg(null) }}>Sign in</button>
              <button role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'on' : ''} onClick={() => { setMode('signup'); setMsg(null) }}>Create account</button>
            </div>
          )}

          <div key={mode} className="auth2-body">
            <h2 className="auth2-h">{mode === 'signup' ? <>Join <em>Scientio</em></> : mode === 'signin' ? <>Welcome <em>back</em></> : <>Reset <em>password</em></>}</h2>
            <p className="muted" style={{ marginTop: -4 }}>{mode === 'signup' ? 'Free for every student and teacher.' : mode === 'signin' ? 'Pick up right where you left off.' : "We'll email you a secure link."}</p>

            {mode !== 'reset' && social && (
              <>
                <div className="social">
                  {providers.google && <button className="btn lg social-btn" onClick={google} disabled={!!busy}>{busy === 'google' ? <span className="spinner sm" /> : <GoogleG />} Continue with Google</button>}
                  {providers.azure && <button className="btn lg social-btn" onClick={microsoft} disabled={!!busy}>{busy === 'azure' ? <span className="spinner sm" /> : <MicrosoftLogo />} Continue with Microsoft</button>}
                </div>
                <div className="divider">or with email</div>
              </>
            )}

            <form className="stack" style={{ gap: 12 }} onSubmit={submit}>
              {mode === 'signup' && <Field icon={User} label="Full name" value={name} onChange={setName} autoComplete="name" />}
              <Field icon={Mail} label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" />
              {mode !== 'reset' && (
                <Field icon={Lock} label="Password" type={show ? 'text' : 'password'} value={password} onChange={setPassword}
                  minLength={mode === 'signup' ? 10 : 6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  right={<button type="button" className="ff-eye" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff /> : <Eye />}</button>} />
              )}
              {mode === 'signup' && password && (
                <div className="pw-meter" aria-label="Password strength">
                  {[0, 1, 2, 3].map(i => <i key={i} className={i < st ? `on s${st}` : ''} />)}
                  <span>{['Too short', 'Weak', 'Okay', 'Strong', 'Excellent'][st]}</span>
                </div>
              )}
              {msg && <div className={`auth-msg ${msg.err ? 'err' : 'ok'}`} role="alert">{msg.t}</div>}
              <button className="btn primary lg block shine" disabled={!!busy}>
                {busy === 'email' ? <span className="spinner sm light" /> : <>{mode === 'signup' ? 'Create account' : mode === 'signin' ? 'Sign in' : 'Send reset link'} <ArrowRight /></>}
              </button>
            </form>

            <div className="row wrap between" style={{ marginTop: 14, fontSize: '.9rem', rowGap: 6 }}>
              {mode === 'signin' && <a href="#" onClick={e => { e.preventDefault(); setMode('reset'); setMsg(null) }}>Forgot password?</a>}
              {mode === 'reset' && <a href="#" onClick={e => { e.preventDefault(); setMode('signin'); setMsg(null) }}>← Back to sign in</a>}
              <span className="faint">By continuing you agree to our <Link to="/terms">Terms</Link> & <Link to="/privacy">Privacy</Link></span>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
