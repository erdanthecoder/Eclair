import { BASE } from '../lib/base'
import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, ArrowRight, ArrowLeft, Check, X, Mail, ArrowUpFromLine, Fingerprint, IdCard } from 'lucide-react'
import { signInWithPasskey, signInWithCard, passkeysSupported } from '../lib/passkey'
import { supabase, errMsg } from '../lib/supabase'
import { firebaseReady, googleIdTokenViaFirebase } from '../lib/firebase'
import { Brand, Logo } from '../components/Logo'
import { startOneTap } from '../lib/onetap'

type Mode = 'signin' | 'signup' | 'reset' | 'link' | 'card'
function fmtCode(v: string) { const c = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10); return c.length > 5 ? `${c.slice(0, 5)}-${c.slice(5)}` : c }
type Last = { name?: string; email?: string; avatar?: string | null; method?: 'google' | 'email' }
const APP_URL = window.location.origin + BASE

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

// Common email typos, fixed with one tap.
const DOMAINS = ['gmail.com', 'outlook.com', 'hotmail.com', 'yahoo.com', 'icloud.com', 'live.com', 'mail.ru', 'yandex.ru', 'protonmail.com']
function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}
function emailFix(email: string): string | null {
  const m = email.trim().toLowerCase().match(/^([^@\s]+)@([^@\s]+)$/)
  if (!m) return null
  const dom = m[2]
  if (DOMAINS.includes(dom)) return null
  const best = DOMAINS.map(d => [d, lev(dom, d)] as const).sort((a, b) => a[1] - b[1])[0]
  return best[1] > 0 && best[1] <= 2 ? `${m[1]}@${best[0]}` : null
}
const validEmail = (e: string) => /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(e.trim())

/** Errors from the server, said the way a person would say them. */
function human(e: unknown): { t: string; action?: 'signin' | 'resend' | 'reset' } {
  const m = errMsg(e)
  if (/invalid login credentials/i.test(m)) return { t: "That email and password don't match. Check for a typo, or reset your password.", action: 'reset' }
  if (/already registered|already exists/i.test(m)) return { t: 'There is already an account with this email.', action: 'signin' }
  if (/email not confirmed/i.test(m)) return { t: 'You still need to confirm your email. The link is in your inbox (check spam too).', action: 'resend' }
  if (/rate limit|too many/i.test(m)) return { t: 'Too many tries in a short time. Wait a minute and try again.' }
  if (/network|fetch/i.test(m)) return { t: "Can't reach Tədqiqat. Check your internet connection." }
  if (/unauthorized-domain/.test(m)) return { t: "Google sign-in isn't allowed on this web address yet. Use tedqiqat.web.app." }
  return { t: m }
}

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]?.toUpperCase() ?? '').join('') || '?'
}

/** A student card that fills itself in while you type. */
function StudentCard({ name, email, mode, last }: { name: string; email: string; mode: Mode; last: Last | null }) {
  const shownName = mode === 'signup' ? name : (last?.name && (!email || email === last.email) ? last.name : name)
  const since = new Date().toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
  const bars = useMemo(() => {
    const src = (email || 'scientio') + shownName
    return Array.from({ length: 34 }, (_, i) => 1 + ((src.charCodeAt(i % src.length) * (i + 7)) % 3))
  }, [email, shownName])
  return (
    <div className={`idcard ${shownName ? 'has-name' : ''}`} aria-hidden>
      <div className="idcard-top">
        <Logo size={26} />
        <span>Tədqiqat</span>
        <small>Student card</small>
      </div>
      <div className="idcard-body">
        <div className="idcard-photo">
          {mode !== 'signup' && last?.avatar && (!email || email === last.email) ? <img src={last.avatar} alt="" /> : <span>{shownName ? initials(shownName) : ''}</span>}
        </div>
        <dl>
          <dt>Name</dt><dd className={shownName ? '' : 'blank'}>{shownName || 'Your name'}</dd>
          <dt>Email</dt><dd className={email ? '' : 'blank'}>{email || 'you@example.com'}</dd>
          <dt>{mode === 'signup' ? 'Member from' : 'Status'}</dt><dd>{mode === 'signup' ? since : shownName ? 'Welcome back' : 'Member'}</dd>
        </dl>
      </div>
      <div className="idcard-foot">
        <div className="idcard-sign"><span>{shownName}</span></div>
        <div className="idcard-bars">{bars.map((w, i) => <i key={i} style={{ width: w }} />)}</div>
      </div>
    </div>
  )
}

export default function AuthPage() {
  const [sp] = useSearchParams()
  const last = useMemo<Last | null>(() => { try { return JSON.parse(localStorage.getItem('scientio-last') || 'null') } catch { return null } }, [])
  const [mode, setMode] = useState<Mode>(sp.get('card') ? 'card' : sp.get('mode') === 'signup' ? 'signup' : 'signin')
  const [step, setStep] = useState(0)                      // sign-up: 0 name, 1 email, 2 password
  const [email, setEmail] = useState(mode === 'signin' ? last?.email ?? '' : '')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [show, setShow] = useState(false)
  const [caps, setCaps] = useState(false)
  const [busy, setBusy] = useState<'' | 'email' | 'google' | 'azure' | 'passkey' | 'card' | 'code'>('')
  const [card, setCard] = useState(() => fmtCode(sp.get('card') ?? ''))
  const [msg, setMsg] = useState<{ t: string; err?: boolean; action?: 'signin' | 'resend' | 'reset' } | null>(null)
  const [sent, setSent] = useState<null | 'confirm' | 'link' | 'reset'>(null)
  const [code, setCode] = useState('')
  const [providers, setProviders] = useState<{ google: boolean; azure: boolean }>({ google: firebaseReady, azure: false })
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const url = import.meta.env.VITE_SUPABASE_URL, key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } }).then(r => r.json())
      .then(s => setProviders({ google: firebaseReady || !!s?.external?.google, azure: !!s?.external?.azure }))
      .catch(() => { /* keep defaults */ })
  }, [])
  useEffect(() => { startOneTap() }, [])
  useEffect(() => { inputRef.current?.focus() }, [mode, step])

  function switchMode(m: Mode) { setMode(m); setStep(0); setMsg(null); setSent(null); setPassword('') }
  const onKeyCaps = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.('CapsLock') ?? false)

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
      if (!/popup-closed|cancelled-popup/.test(errMsg(e))) setMsg({ ...human(e), err: true })
    }
    setBusy('')
  }
  async function microsoft() {
    setBusy('azure'); setMsg(null)
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'azure', options: { redirectTo: APP_URL, scopes: 'email openid profile' } })
    if (error) { setMsg({ ...human(error), err: true }); setBusy('') }
  }

  const fix = emailFix(email)
  const rules = [
    { ok: password.length >= 10, t: 'At least 10 characters' },
    { ok: /[\d\W_]/.test(password), t: 'A number or a symbol' },
    { ok: !!password && !(name.trim().length > 2 && password.toLowerCase().includes(name.trim().split(/\s+/)[0].toLowerCase())) && !password.toLowerCase().includes(email.split('@')[0].toLowerCase() || '\u0000'), t: "Not your name or email" },
  ]
  const pwOk = rules.every(r => r.ok)

  async function submit(e: FormEvent) {
    e.preventDefault(); setMsg(null)
    if (mode === 'signup' && step < 2) {
      if (step === 0 && name.trim().length < 2) return setMsg({ t: 'Type your name (at least two letters).', err: true })
      if (step === 1 && !validEmail(email)) return setMsg({ t: "That doesn't look like an email address yet.", err: true })
      setStep(step + 1); return
    }
    if (!validEmail(email)) return setMsg({ t: "That doesn't look like an email address yet.", err: true })
    if (mode === 'signup' && !pwOk) return setMsg({ t: 'Your password needs a little more. See the list above.', err: true })
    setBusy('email')
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { full_name: name.trim() }, emailRedirectTo: APP_URL } })
        if (error) throw error
        if (data.user && data.user.identities?.length === 0) throw new Error('already registered')
        if (!data.session) setSent('confirm')
      } else if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
        if (error) throw error
      } else if (mode === 'link') {
        const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: false, emailRedirectTo: APP_URL } })
        if (error && !/signups not allowed|not found/i.test(error.message)) throw error
        setSent('link')
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: `${APP_URL}settings?tab=security` })
        if (error) throw error
        setSent('reset')
      }
    } catch (err) { setMsg({ ...human(err), err: true }) }
    setBusy('')
  }

  async function useCode(e: FormEvent) {
    e.preventDefault(); setMsg(null); setBusy('code')
    const type = sent === 'confirm' ? 'signup' : sent === 'reset' ? 'recovery' : 'email'
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type })
    setBusy('')
    if (error) return setMsg({ t: /expired|invalid/i.test(error.message) ? 'That code is wrong or too old. Check the newest email, or send it again.' : human(error).t, err: true })
    if (sent === 'reset') window.location.assign(`${APP_URL}settings?tab=security`)
  }

  async function resend() {
    setBusy('email')
    const { error } = await supabase.auth.resend({ type: 'signup', email: email.trim(), options: { emailRedirectTo: APP_URL } })
    setBusy('')
    setMsg(error ? { ...human(error), err: true } : { t: 'Sent again. It can take a minute to arrive.' })
  }

  async function passkey() {
    setMsg(null); setBusy('passkey')
    try { await signInWithPasskey() } catch (e) { setMsg({ t: errMsg(e), err: true }) } finally { setBusy('') }
  }
  async function cardSubmit(e?: FormEvent) {
    e?.preventDefault(); setMsg(null); setBusy('card')
    try { await signInWithCard(card) } catch (err) { setMsg({ t: errMsg(err), err: true }) } finally { setBusy('') }
  }
  // scanned a card's QR code: sign straight in
  const autoCard = useRef(false)
  useEffect(() => {
    if (autoCard.current || mode !== 'card' || card.replace(/-/g, '').length !== 10) return
    autoCard.current = true
    cardSubmit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const social = providers.google || providers.azure
  const heading = mode === 'signup'
    ? ['First, what should we call you?', `Nice to meet you, ${name.trim().split(/\s+/)[0]}. Your email?`, 'Last step: pick a password.'][step]
    : mode === 'signin' ? (last?.name ? `Welcome back, ${last.name.split(' ')[0]}.` : 'Welcome back.')
    : mode === 'link' ? 'Get a sign-in link by email.' : mode === 'card' ? 'Sign in with your school card.' : 'Forgot your password?'

  return (
    <div className="signin">
      <header className="signin-top">
        <Link to="/" className="brand" viewTransition><Brand size={34} /></Link>
        {mode === 'signup'
          ? <span>Have an account? <button className="linkish" onClick={() => switchMode('signin')}>Sign in</button></span>
          : <span>New here? <button className="linkish" onClick={() => switchMode('signup')}>Create an account</button></span>}
      </header>

      <main className="signin-main">
        <section className="signin-form">
          {sent ? (
            <div className="sent">
              <div className="sent-icon"><Mail /></div>
              <h1>Check your inbox</h1>
              <p>
                {sent === 'confirm' && <>We sent a confirmation link to <b>{email}</b>. Tap it and you're in.</>}
                {sent === 'link' && <>If <b>{email}</b> has an account, a sign-in link is on its way. Open it on this device.</>}
                {sent === 'reset' && <>If <b>{email}</b> has an account, a link to set a new password is on its way.</>}
              </p>
              <form className="code-box" onSubmit={useCode}>
                <label htmlFor="email-code">Got a code in the email? Type it here instead.</label>
                <div className="row" style={{ gap: 8 }}>
                  <input id="email-code" className="input code-input" inputMode="numeric" autoComplete="one-time-code" maxLength={10} placeholder="123456"
                    value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
                  <button className="btn primary" disabled={code.length < 6 || !!busy}>{busy === 'code' ? 'Checking' : 'Continue'}</button>
                </div>
              </form>
              <p className="faint">Nothing after a minute? Look in spam or promotions.</p>
              <div className="row wrap" style={{ gap: 8 }}>
                {sent === 'confirm' && <button className="btn" onClick={resend} disabled={!!busy}>Send it again</button>}
                <button className="btn ghost" onClick={() => switchMode('signin')}><ArrowLeft /> Back to sign in</button>
              </div>
              {msg && <div className={`auth-note ${msg.err ? 'err' : ''}`} role="status">{msg.t}</div>}
            </div>
          ) : (
            <>
              {mode === 'signup' && (
                <div className="steps-mini" aria-label={`Step ${step + 1} of 3`}>
                  {[0, 1, 2].map(i => <i key={i} className={i < step ? 'done' : i === step ? 'on' : ''} />)}
                  <span>Step {step + 1} of 3</span>
                </div>
              )}
              <h1 key={mode + step} className="signin-h">{heading}</h1>
              {mode === 'signin' && <p className="signin-sub">Your tasks and progress are where you left them.</p>}
              {mode === 'signup' && step === 0 && <p className="signin-sub">Free for students and teachers. Takes about 30 seconds.</p>}
              {(mode === 'reset' || mode === 'link') && <p className="signin-sub">{mode === 'reset' ? "Type your email and we'll send you a link to choose a new one." : 'No password needed. Tap the link in the email and you are signed in.'}</p>}

              {(mode === 'signin' || (mode === 'signup' && step === 0)) && social && (
                <>
                  <div className="social">
                    {providers.google && (
                      <button className="btn lg social-btn" onClick={google} disabled={!!busy}>
                        {busy === 'google' ? <span className="spinner sm" /> : <GoogleG />} Continue with Google
                        {mode === 'signin' && last?.method === 'google' && <span className="last-used">Last used</span>}
                      </button>
                    )}
                    {providers.azure && <button className="btn lg social-btn" onClick={microsoft} disabled={!!busy}>{busy === 'azure' ? <span className="spinner sm" /> : <MicrosoftLogo />} Continue with Microsoft</button>}
                  </div>
                  {mode === 'signin' && <div className="alt-ways">
                  {passkeysSupported() && <button className="btn lg" onClick={passkey} disabled={!!busy}>{busy === 'passkey' ? <span className="spinner sm" /> : <Fingerprint />} Passkey</button>}
                  <button className="btn lg" onClick={() => switchMode('card')} disabled={!!busy}><IdCard /> School card</button>
                </div>}
                  <div className="divider">{mode === 'signup' ? 'or sign up with email' : 'or with email'}</div>
                </>
              )}


              {mode === 'signin' && !social && <div className="alt-ways">
                  {passkeysSupported() && <button className="btn lg" onClick={passkey} disabled={!!busy}>{busy === 'passkey' ? <span className="spinner sm" /> : <Fingerprint />} Passkey</button>}
                  <button className="btn lg" onClick={() => switchMode('card')} disabled={!!busy}><IdCard /> School card</button>
                </div>}

              {mode === 'card' ? (
                <form className="signin-fields" onSubmit={cardSubmit} noValidate>
                  <p className="signin-sub" style={{ marginTop: -6 }}>Type the code under your name on the card your teacher gave you, or scan the QR code with your camera.</p>
                  <label className="fld">
                    <span>Card code</span>
                    <input ref={inputRef} className="card-code" value={card} onChange={e => { setCard(fmtCode(e.target.value)); setMsg(null) }} placeholder="ABCDE-12345"
                      autoComplete="one-time-code" autoCapitalize="characters" spellCheck={false} inputMode="text" maxLength={11} aria-label="Card code" />
                  </label>
                  {msg && <div className={`auth-note ${msg.err ? 'err' : ''}`} role="alert">{msg.t}</div>}
                  <div className="signin-actions">
                    <button className="btn primary lg block" disabled={!!busy || card.replace(/-/g, '').length !== 10}>
                      {busy === 'card' ? <span className="spinner sm light" /> : <>Sign in <ArrowRight /></>}
                    </button>
                  </div>
                </form>
              ) : (
              <form className="signin-fields" onSubmit={submit} noValidate>
                {mode === 'signup' && step === 0 && (
                  <label className="fld">
                    <span>Full name</span>
                    <input ref={inputRef} value={name} onChange={e => setName(e.target.value)} autoComplete="name" maxLength={80} placeholder="Alex Morgan" />
                  </label>
                )}

                {((mode === 'signup' && step === 1) || mode !== 'signup') && (
                  <label className="fld">
                    <span>Email</span>
                    <input ref={mode === 'signup' || !email ? inputRef : undefined} type="email" value={email} onChange={e => setEmail(e.target.value.replace(/\s/g, ''))} autoComplete="email" inputMode="email" placeholder="you@school.org" />
                    {fix && <button type="button" className="fix" onClick={() => setEmail(fix)}>Did you mean <b>{fix}</b>?</button>}
                  </label>
                )}

                {(mode === 'signin' || (mode === 'signup' && step === 2)) && (
                  <label className="fld">
                    <span className="row between">
                      Password
                      {mode === 'signin' && <button type="button" className="linkish small" onClick={() => switchMode('reset')}>Forgot it?</button>}
                    </span>
                    <span className="pw-wrap">
                      <input ref={mode === 'signup' || email ? inputRef : undefined} type={show ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} onKeyUp={onKeyCaps} onKeyDown={onKeyCaps}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder={mode === 'signup' ? '10 characters or more' : ''} />
                      <button type="button" className="eye" onClick={() => setShow(s => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff /> : <Eye />}</button>
                    </span>
                    {caps && <span className="caps"><ArrowUpFromLine size={14} /> Caps Lock is on</span>}
                  </label>
                )}

                {mode === 'signup' && step === 2 && (
                  <ul className="rules">
                    {rules.map(r => <li key={r.t} className={r.ok ? 'ok' : ''}>{r.ok ? <Check /> : <X />} {r.t}</li>)}
                  </ul>
                )}

                {msg && (
                  <div className={`auth-note ${msg.err ? 'err' : ''}`} role="alert">
                    {msg.t}
                    {msg.action === 'signin' && <> <button type="button" className="linkish" onClick={() => switchMode('signin')}>Sign in instead</button></>}
                    {msg.action === 'resend' && <> <button type="button" className="linkish" onClick={resend}>Send the link again</button></>}
                    {msg.action === 'reset' && <> <button type="button" className="linkish" onClick={() => switchMode('reset')}>Reset password</button></>}
                  </div>
                )}

                <div className="signin-actions">
                  {mode === 'signup' && step > 0 && <button type="button" className="btn lg" onClick={() => { setStep(step - 1); setMsg(null) }} aria-label="Back"><ArrowLeft /></button>}
                  <button className="btn primary lg block" disabled={!!busy}>
                    {busy === 'email' ? <span className="spinner sm light" /> : <>{
                      mode === 'signup' ? (step < 2 ? 'Continue' : 'Create my account')
                        : mode === 'signin' ? 'Sign in' : mode === 'link' ? 'Email me a link' : 'Send reset link'
                    } <ArrowRight /></>}
                  </button>
                </div>
              </form>
              )}

              <div className="signin-alt">
                {mode === 'signin' && <button className="linkish" onClick={() => switchMode('link')}>Sign in with an email link instead</button>}
                {(mode === 'reset' || mode === 'link' || mode === 'card') && <button className="linkish" onClick={() => switchMode('signin')}><ArrowLeft size={14} /> {mode === 'card' ? 'Sign in another way' : 'Back to sign in'}</button>}
              </div>
            </>
          )}
        </section>

        <section className="signin-desk">
          <StudentCard name={name} email={email} mode={mode} last={last} />
          <p className="desk-note">{mode === 'signup' ? 'Your card fills in as you type.' : 'One account works on your phone, laptop and school computer.'}</p>
        </section>
      </main>

      <footer className="signin-foot">By continuing you agree to the <Link to="/terms">Terms</Link> and <Link to="/privacy">Privacy policy</Link>.</footer>
    </div>
  )
}
