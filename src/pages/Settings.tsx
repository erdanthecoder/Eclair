import { useEffect, useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { User, ShieldCheck, BadgeCheck, Zap, Palette, LogOut, Upload, KeyRound, Smartphone, Trash2, Check } from 'lucide-react'
import type { Factor } from '@supabase/supabase-js'
import { supabase, errMsg, publicUrl, safeName } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { SUBJECTS, type Curriculum } from '../lib/types'
import { CurriculumPicker } from '../components/CurriculumPicker'
import { Avatar } from '../components/Avatar'
import { BadgePills } from '../components/Badges'
import { useToast } from '../components/Toast'
import { ModeSwatches } from '../components/ModePicker'
import { getMode, setMode, type Mode } from '../lib/modes'
import { useFocus } from '../lib/focus'
import { addPasskey, passkeysSupported, deviceName } from '../lib/passkey'
import { Fingerprint } from 'lucide-react'

type Tab = 'profile' | 'security' | 'badges' | 'goplus' | 'appearance'

export default function Settings() {
  const [sp, setSp] = useSearchParams()
  const tab = (sp.get('tab') as Tab) || 'profile'
  const NAV: [Tab, string, typeof User][] = [
    ['profile', 'Profile', User], ['security', 'Security', ShieldCheck], ['badges', 'Badges & verification', BadgeCheck],
    ['goplus', 'Tədqiqat Go+', Zap], ['appearance', 'Modes', Palette],
  ]
  return (
    <>
      <h1>Settings</h1>
      <div className="settings-grid" style={{ marginTop: 16 }}>
        <nav className="settings-nav">
          {NAV.map(([k, label, Icon]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setSp({ tab: k })}><Icon /> {label}</button>)}
          <button onClick={() => supabase.auth.signOut()} style={{ color: 'var(--danger)' }}><LogOut /> Sign out</button>
        </nav>
        <div className="stack page-in" key={tab}>
          {tab === 'profile' && <><AboutCard /><ProfileSettings /></>}
          {tab === 'security' && <SecuritySettings />}
          {tab === 'badges' && <BadgeSettings />}
          {tab === 'goplus' && <GoPlus />}
          {tab === 'appearance' && <Appearance />}
        </div>
      </div>
    </>
  )
}

function ProfileSettings() {
  const { profile, refreshProfile } = useAuth()
  const toast = useToast()
  const [f, setF] = useState({ display_name: '', username: '', bio: '', school: '', subjects: [] as string[], curriculum: null as Curriculum | null })
  const [busy, setBusy] = useState(false)
  useEffect(() => { if (profile) setF({ display_name: profile.display_name, username: profile.username ?? '', bio: profile.bio, school: profile.school, subjects: profile.subjects, curriculum: profile.curriculum }) }, [profile])
  if (!profile) return null

  async function uploadImg(bucket: 'edu-avatars' | 'edu-banners', file: File | undefined) {
    if (!file || !profile) return
    if (!file.type.startsWith('image/')) return toast('Please choose an image', 'error')
    const path = `${profile.id}/${Date.now()}-${safeName(file.name)}`
    const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type })
    if (error) return toast(errMsg(error), 'error')
    const col = bucket === 'edu-avatars' ? 'avatar_url' : 'banner_url'
    const { error: e2 } = await supabase.from('edu_profiles').update({ [col]: publicUrl(bucket, path) }).eq('id', profile.id)
    if (e2) return toast(errMsg(e2), 'error')
    toast(bucket === 'edu-avatars' ? 'Profile photo updated' : 'Background updated'); refreshProfile()
  }

  async function save(e: FormEvent) {
    e.preventDefault(); if (!profile) return
    const username = f.username.trim().toLowerCase()
    if (username && !/^[a-z0-9_]{3,24}$/.test(username)) return toast('Username: 3–24 letters, numbers or _', 'error')
    setBusy(true)
    const { error } = await supabase.from('edu_profiles').update({
      display_name: f.display_name.trim() || 'Learner', username: username || null, bio: f.bio.slice(0, 400), school: f.school.slice(0, 120), subjects: f.subjects.slice(0, 8), curriculum: f.curriculum,
    }).eq('id', profile.id)
    setBusy(false)
    if (error) return toast(error.code === '23505' ? 'That username is taken' : errMsg(error), 'error')
    toast('Profile saved'); refreshProfile()
  }

  return (
    <>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="banner" style={{ borderRadius: 0, height: 160, boxShadow: 'none', ...(profile.banner_url ? { backgroundImage: `url("${encodeURI(profile.banner_url)}")` } : {}) }}>
          <label className="btn sm" style={{ position: 'absolute', right: 12, bottom: 12, background: 'rgba(0,0,0,.45)', color: '#fff', borderColor: 'transparent' }}>
            <Upload /> Background<input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => uploadImg('edu-banners', e.target.files?.[0])} />
          </label>
        </div>
        <div className="row" style={{ padding: '0 20px 20px', marginTop: -40, alignItems: 'flex-end', gap: 14 }}>
          <div style={{ border: '4px solid var(--surface)', borderRadius: '50%' }}><Avatar url={profile.avatar_url} name={profile.display_name} size={88} /></div>
          <label className="btn sm"><Upload /> Photo<input hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => uploadImg('edu-avatars', e.target.files?.[0])} /></label>
        </div>
      </div>
      <form className="card stack" onSubmit={save}>
        <h2 style={{ margin: 0 }}>Master your profile</h2>
        <div className="grid cols-2" style={{ gap: 12 }}>
          <label className="field">Display name<input className="input" maxLength={60} value={f.display_name} onChange={e => setF({ ...f, display_name: e.target.value })} /></label>
          <label className="field">Username<input className="input" maxLength={24} value={f.username} onChange={e => setF({ ...f, username: e.target.value })} placeholder="your_name" /></label>
        </div>
        <label className="field">Bio<textarea className="input" rows={3} maxLength={400} value={f.bio} onChange={e => setF({ ...f, bio: e.target.value })} placeholder="What do you teach or study? What are you great at explaining?" /></label>
        <div className="field">My education system
          <CurriculumPicker value={f.curriculum} onChange={c => setF({ ...f, curriculum: c })} allLabel="Not set" />
          <span className="faint" style={{ fontWeight: 400 }}>Discover shows resources for your system first, and new resources use it by default.</span>
        </div>
        <label className="field">School / institution<input className="input" maxLength={120} value={f.school} onChange={e => setF({ ...f, school: e.target.value })} /></label>
        <div className="field">Subjects
          <div className="row wrap" style={{ gap: 6 }}>
            {SUBJECTS.map(s => {
              const on = f.subjects.includes(s)
              return <button type="button" key={s} className={`chip ${on ? 'primary' : ''}`} style={{ cursor: 'pointer' }} onClick={() => setF({ ...f, subjects: on ? f.subjects.filter(x => x !== s) : [...f.subjects, s] })}>{on && <Check />}{s}</button>
            })}
          </div>
        </div>
        <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={busy}>Save profile</button>
      </form>
    </>
  )
}

function SecuritySettings() {
  const toast = useToast()
  const { session, recheckMfa } = useAuth()
  const [factors, setFactors] = useState<Factor[]>([])
  const [enroll, setEnroll] = useState<{ id: string; qr: string; secret: string } | null>(null)
  const [code, setCode] = useState('')
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')

  const load = () => supabase.auth.mfa.listFactors().then(({ data }) => setFactors(data?.all ?? []))
  useEffect(() => { load() }, [])
  const verified = factors.filter(f => f.factor_type === 'totp' && f.status === 'verified')

  async function startEnroll() {
    // clean up abandoned attempts first
    for (const f of factors.filter(f => f.status === 'unverified')) await supabase.auth.mfa.unenroll({ factorId: f.id })
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: `Authenticator ${new Date().toLocaleDateString()}`, issuer: 'Tədqiqat' })
    if (error) return toast(errMsg(error), 'error')
    setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret })
  }
  async function confirmEnroll() {
    if (!enroll) return
    const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: enroll.id, code: code.trim() })
    if (error) return toast(errMsg(error), 'error')
    setEnroll(null); setCode(''); toast('Two-step verification is on 🔒'); load(); recheckMfa()
  }
  async function remove(id: string) {
    if (!confirm('Remove this authenticator? Your account will be less secure.')) return
    const { error } = await supabase.auth.mfa.unenroll({ factorId: id })
    if (error) return toast(errMsg(error), 'error')
    toast('Authenticator removed'); load(); recheckMfa()
  }
  async function changePw(e: FormEvent) {
    e.preventDefault()
    if (pw.length < 10) return toast('Use at least 10 characters', 'error')
    if (pw !== pw2) return toast('Passwords do not match', 'error')
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) return toast(errMsg(error), 'error')
    setPw(''); setPw2(''); toast('Password updated')
  }

  return (
    <>
      <Passkeys />
      <div className="card stack">
        <div className="row between wrap">
          <div><h2 style={{ margin: 0 }}><Smartphone size={20} style={{ verticalAlign: -3 }} /> Authenticator app (2FA)</h2>
            <p className="faint" style={{ margin: 0 }}>Google Authenticator, Microsoft Authenticator, Authy, 1Password…</p></div>
          {verified.length > 0 ? <span className="chip success"><ShieldCheck /> On</span> : <span className="chip warn">Off</span>}
        </div>
        {verified.map(f => (
          <div key={f.id} className="file-row"><KeyRound /><span style={{ flex: 1 }}>{f.friendly_name || 'Authenticator'}</span>
            <button className="btn ghost sm danger" onClick={() => remove(f.id)}><Trash2 /> Remove</button></div>
        ))}
        {!enroll && <button className="btn primary" style={{ alignSelf: 'flex-start' }} onClick={startEnroll}><ShieldCheck /> {verified.length ? 'Add another authenticator' : 'Set up authenticator'}</button>}
        {enroll && (
          <div className="row wrap" style={{ gap: 20, alignItems: 'flex-start' }}>
            <img className="qr" src={enroll.qr} alt="Scan with your authenticator app" />
            <div className="stack" style={{ flex: 1, minWidth: 220 }}>
              <div><b>1.</b> Scan this QR code with your authenticator app.</div>
              <div className="faint">Can't scan? Enter this key: <code className="mono" style={{ wordBreak: 'break-all' }}>{enroll.secret}</code></div>
              <div><b>2.</b> Enter the 6-digit code it shows.</div>
              <input className="input mono" inputMode="numeric" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))} placeholder="123456" style={{ letterSpacing: '.3em', fontSize: '1.1rem' }} />
              <div className="row"><button className="btn primary" disabled={code.length !== 6} onClick={confirmEnroll}>Verify & turn on</button><button className="btn ghost" onClick={() => setEnroll(null)}>Cancel</button></div>
            </div>
          </div>
        )}
      </div>
      <form className="card stack" onSubmit={changePw}>
        <h2 style={{ margin: 0 }}><KeyRound size={20} style={{ verticalAlign: -3 }} /> Password</h2>
        <p className="faint" style={{ margin: 0 }}>Signed in as {session?.user.email}. Signed in with Google? You can add a password too.</p>
        <div className="grid cols-2" style={{ gap: 10 }}>
          <input className="input" type="password" autoComplete="new-password" placeholder="New password (10+ characters)" value={pw} onChange={e => setPw(e.target.value)} />
          <input className="input" type="password" autoComplete="new-password" placeholder="Repeat new password" value={pw2} onChange={e => setPw2(e.target.value)} />
        </div>
        <button className="btn" style={{ alignSelf: 'flex-start' }}>Update password</button>
      </form>
      <div className="card stack">
        <h2 style={{ margin: 0 }}>Sessions</h2>
        <p className="faint" style={{ margin: 0 }}>Lost a device? Sign out of Tədqiqat everywhere.</p>
        <button className="btn danger" style={{ alignSelf: 'flex-start' }} onClick={() => supabase.auth.signOut({ scope: 'global' })}><LogOut /> Sign out of all devices</button>
      </div>
    </>
  )
}

function BadgeSettings() {
  const { profile } = useAuth()
  const toast = useToast()
  const [evidence, setEvidence] = useState('')
  const [reqs, setReqs] = useState<{ id: string; status: string; created_at: string }[]>([])
  const load = () => { if (profile) supabase.from('edu_verification_requests').select('id, status, created_at').eq('user_id', profile.id).order('created_at', { ascending: false }).then(({ data }) => setReqs(data ?? [])) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [profile])
  if (!profile) return null
  const pending = reqs.some(r => r.status === 'pending')

  async function send(e: FormEvent) {
    e.preventDefault(); if (!profile) return
    const { error } = await supabase.from('edu_verification_requests').insert({ user_id: profile.id, evidence: evidence.trim() })
    if (error) return toast(errMsg(error), 'error')
    setEvidence(''); toast('Request sent for review'); load()
  }

  return (
    <>
      <div className="card stack">
        <h2 style={{ margin: 0 }}>Your badges</h2>
        {(profile.is_owner || profile.teacher_verified || profile.creator_verified || profile.go_plus) ? <BadgePills p={profile} /> : <p className="faint" style={{ margin: 0 }}>No badges yet.</p>}
        <div className="grid cols-2" style={{ gap: 10, marginTop: 6 }}>
          <div className="editor-item"><span className="badge-pill teacher" style={{ alignSelf: 'flex-start' }}>Teacher verified</span><span className="faint">Blue check: educated, legit educators whose resources are detailed and serious.</span></div>
          <div className="editor-item"><span className="badge-pill creator" style={{ alignSelf: 'flex-start' }}>Verified creator</span><span className="faint">Green check: Go+ members who publish many high-quality resources.</span></div>
        </div>
      </div>
      {!profile.teacher_verified && (
        <form className="card stack" onSubmit={send}>
          <h2 style={{ margin: 0 }}><BadgeCheck size={20} color="var(--blue-check)" style={{ verticalAlign: -3 }} /> Request Teacher verification</h2>
          <p className="faint" style={{ margin: 0 }}>Tell us where you teach or study, your subjects and qualifications, and a link we can check (school staff page, LinkedIn…). Detailed, serious resources help a lot.</p>
          <textarea className="input" rows={4} minLength={20} maxLength={3000} required value={evidence} onChange={e => setEvidence(e.target.value)} disabled={pending} />
          <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={pending}>{pending ? 'Request pending' : 'Send request'}</button>
          {reqs.map(r => <div key={r.id} className="faint">Request from {new Date(r.created_at).toLocaleDateString()}: <b>{r.status}</b></div>)}
        </form>
      )}
    </>
  )
}

function GoPlus() {
  const { profile } = useAuth()
  return (
    <div className="goplus-card stack">
      <div className="row between wrap"><h2 style={{ margin: 0, color: '#fff' }}>✦ Tədqiqat Go+</h2>{profile?.go_plus ? <span className="chip">Active</span> : <span className="chip">Coming soon</span>}</div>
      <p style={{ color: 'rgba(255,255,255,.85)', margin: 0 }}>For creators who take their resources seriously.</p>
      <div className="stack" style={{ gap: 8 }}>
        <div className="row"><Zap size={18} /> Priority review: resources checked in <b>&nbsp;1–3 days&nbsp;</b> (standard is 4–7)</div>
        <div className="row"><BadgeCheck size={18} /> Eligible for the green Verified creator check</div>
        <div className="row"><Upload size={18} /> Sell your resources when paid resources launch</div>
      </div>
      <a href="/goplus" className="btn" style={{ alignSelf: 'flex-start', background: 'linear-gradient(135deg, #ffe29a, #ffb547)', color: '#1e1b4b', border: 0 }}>Open the Go+ page</a>
    </div>
  )
}

function Appearance() {
  const [mode, setM] = useState<Mode>(getMode)
  const focus = useFocus()
  return (
    <>
      <div className="card stack">
        <div><h2 style={{ margin: 0 }}>Look</h2><p className="faint" style={{ margin: 0 }}>Pick how Tədqiqat feels. Changes instantly on this device.</p></div>
        <ModeSwatches value={mode} onPick={m => { setM(m); setMode(m) }} />
      </div>
      <div className="card stack">
        <div><h2 style={{ margin: 0 }}>Focus mode</h2><p className="faint" style={{ margin: 0 }}>25 minutes of distraction-free study (navigation hides), then a 5-minute break. Focus minutes count towards your streak.</p></div>
        <button className="btn primary" style={{ alignSelf: 'flex-start' }} onClick={() => (focus.on ? focus.stop() : focus.start(25))}>{focus.on ? 'Stop Focus mode' : 'Start Focus mode'}</button>
      </div>
    </>
  )
}

type PK = { id: string; name: string; created_at: string; last_used_at: string | null }
function Passkeys() {
  const toast = useToast()
  const [keys, setKeys] = useState<PK[] | null>(null)
  const [busy, setBusy] = useState(false)
  const load = () => supabase.from('edu_passkeys').select('id, name, created_at, last_used_at').order('created_at').then(({ data }) => setKeys((data ?? []) as PK[]))
  useEffect(() => { load() }, [])
  async function add() {
    setBusy(true)
    try { if (await addPasskey(deviceName())) { toast('Passkey added. Next time, sign in with it.'); load() } }
    catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  async function remove(k: PK) {
    if (!confirm(`Remove the passkey "${k.name}"? You can add it again later.`)) return
    const { error } = await supabase.from('edu_passkeys').delete().eq('id', k.id)
    if (error) return toast(errMsg(error), 'error')
    load()
  }
  return (
    <div className="card stack">
      <div className="row between wrap">
        <div><h2 style={{ margin: 0 }}><Fingerprint size={20} style={{ verticalAlign: -3 }} /> Passkeys</h2>
          <p className="faint" style={{ margin: 0 }}>Sign in with your face, fingerprint or screen lock instead of a password.</p></div>
        {keys && keys.length > 0 ? <span className="chip success"><Check /> {keys.length} saved</span> : <span className="chip">None yet</span>}
      </div>
      {keys?.map(k => (
        <div key={k.id} className="file-row"><Fingerprint /><span style={{ flex: 1 }}>{k.name}<span className="faint" style={{ display: 'block', fontSize: '.8rem' }}>Added {new Date(k.created_at).toLocaleDateString()}{k.last_used_at ? `, last used ${new Date(k.last_used_at).toLocaleDateString()}` : ''}</span></span>
          <button className="btn ghost sm danger" onClick={() => remove(k)}><Trash2 /> Remove</button></div>
      ))}
      {passkeysSupported()
        ? <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={add}><Fingerprint /> {busy ? 'Waiting for your device' : 'Add a passkey on this device'}</button>
        : <p className="faint" style={{ margin: 0 }}>This browser cannot make passkeys. Try Chrome, Safari or Edge.</p>}
    </div>
  )
}

const ROLE_LABEL = { student: 'Student', teacher: 'Teacher', staff: 'School staff', parent: 'Parent or carer', other: 'Something else' } as const
const AGE_LABEL = { under13: '12 or under', '13-15': '13 to 15', '16-17': '16 or 17', '18+': '18 or over' } as const
function AboutCard() {
  const { profile } = useAuth()
  if (!profile?.about_done_at) return null
  const rows: [string, string][] = [
    ['I am', profile.role ? ROLE_LABEL[profile.role] : ''], ['Age', profile.age_band ? AGE_LABEL[profile.age_band] : ''],
    ...(profile.year_group ? [['Year', profile.year_group] as [string, string]] : []),
    ...(profile.country ? [['Country', profile.country] as [string, string]] : []),
  ]
  return (
    <div className="card stack">
      <div className="row between wrap"><h2 style={{ margin: 0 }}>About you</h2><span className="chip">Locked</span></div>
      <dl className="about-dl">{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="faint" style={{ margin: 0 }}>Something wrong? <Link to="/support">Ask Tədqiqat support</Link> to change it.</p>
    </div>
  )
}
