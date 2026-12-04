import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import QRCode from 'qrcode'
import {
  School, KeyRound, Plus, Users, BookOpen, Trophy, Printer, IdCard, Settings2, ArrowLeft, Copy, RefreshCw,
  CalendarClock, Check, Trash2, Clock, ChevronRight, LogOut, BadgeCheck, Power, Lock,
} from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import {
  myOrgs, createOrg, joinWithCode, orgCodes, newOrgCode, setRole, requestVerify, verifyOrg, createClass, assign,
  makeSeats, newSeatCode, league, myAssignments, getOrg, getMembers, getClasses, getClassMembers, getClassWork, getSeats,
  fmtCard, cardLink, type MyOrg, type Org as OrgT, type Klass, type Member, type Seat, type LeagueRow, type Assignment, type Role,
} from '../lib/orgs'
import { VerifiedSchool, Crest, SchoolSeal } from '../components/OrgBadge'
import { Avatar } from '../components/Avatar'
import { useToast } from '../components/Toast'
import { SUBJECTS } from '../lib/types'

const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`
const ROLE_NAME: Record<Role, string> = { admin: 'School admin', teacher: 'Teacher', student: 'Student' }

export default function OrgPage() {
  const { profile } = useAuth()
  const [sp, setSp] = useSearchParams()
  const [orgs, setOrgs] = useState<MyOrg[] | null>(null)
  const [adding, setAdding] = useState(false)
  const load = useCallback(() => myOrgs().then(setOrgs).catch(() => setOrgs([])), [])
  useEffect(() => { load() }, [load])

  const want = sp.get('o')
  const [visit, setVisit] = useState<MyOrg | null>(null)
  useEffect(() => {
    if (!profile?.is_owner || !want || !orgs || orgs.some(o => o.id === want)) return
    getOrg(want).then(o => o && setVisit({ id: o.id, name: o.name, city: o.city, country: o.country, verified: o.verified, accent: o.accent, role: 'admin', requested: !!o.verify_requested_at, members: 0, visitor: true }))
  }, [profile, want, orgs])
  if (!orgs) return <div className="skeleton" style={{ height: 360 }} />
  if (visit && visit.id === want && !adding) return <div className="org stack" style={{ gap: 18 }}><OrgView key={visit.id} mine={visit} onChanged={load} onAdd={() => setAdding(true)} /></div>
  const pick = orgs.find(o => o.id === want) ?? orgs[0]
  if (!pick || adding) return <OrgStart hasOrgs={orgs.length > 0} onBack={() => setAdding(false)} onDone={id => { setAdding(false); load().then(() => setSp({ o: id })) }} />
  return (
    <div className="org stack" style={{ gap: 18 }}>
      {orgs.length > 1 && (
        <div className="org-switch" role="tablist" aria-label="Your schools">
          {orgs.map(o => (
            <button key={o.id} role="tab" aria-selected={o.id === pick.id} className={o.id === pick.id ? 'on' : ''} onClick={() => setSp({ o: o.id })}>
              <Crest name={o.name} accent={o.accent} size={20} /> {o.name} {o.verified && <SchoolSeal size={14} />}
            </button>
          ))}
        </div>
      )}
      <OrgView key={pick.id} mine={pick} onChanged={load} onAdd={() => setAdding(true)} />
    </div>
  )
}

/* ---------- join or start ---------- */

function OrgStart({ hasOrgs, onDone, onBack }: { hasOrgs: boolean; onDone: (id: string) => void; onBack: () => void }) {
  const toast = useToast()
  const { profile } = useAuth()
  const canRun = !!profile && (profile.is_owner || ((profile.role === 'teacher' || profile.role === 'staff') && profile.age_band === '18+'))
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState<'' | 'join' | 'make'>('')
  const [f, setF] = useState({ name: '', city: '', country: '' })
  const [err, setErr] = useState('')

  async function join(e: FormEvent) {
    e.preventDefault(); setErr(''); setBusy('join')
    try {
      const r = await joinWithCode(code)
      toast(r.class_name ? `You joined ${r.class_name} at ${r.name}` : r.role === 'student' ? `You joined ${r.name}` : `You joined ${r.name} as ${ROLE_NAME[r.role].toLowerCase()}`)
      onDone(r.org)
    } catch (e) { setErr(errMsg(e)) } finally { setBusy('') }
  }
  async function make(e: FormEvent) {
    e.preventDefault(); setBusy('make')
    try { const id = await createOrg(f.name, f.city, f.country); toast(`${f.name} is set up. You are the school admin.`); onDone(id) }
    catch (e) { toast(errMsg(e), 'error') } finally { setBusy('') }
  }

  return (
    <div className="org-start stack" style={{ gap: 22 }}>
      {hasOrgs && <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={onBack}><ArrowLeft /> Back</button>}
      <div>
        <h1>Your school on Scientio</h1>
        <p className="muted" style={{ maxWidth: 620 }}>Join your school or class with the code your teacher gave you. Teachers set work, see how the class is doing and can print sign-in cards for students without an email.</p>
      </div>
      <div className="org-start-grid">
        <form className="card stack org-join" onSubmit={join}>
          <div className="row" style={{ gap: 10 }}><span className="org-ico"><KeyRound /></span><div><h2 style={{ margin: 0 }}>I have a code</h2><span className="faint">From your teacher or school</span></div></div>
          <input className="input code-input" value={code} onChange={e => { setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 12)); setErr('') }}
            placeholder="e.g. K7Q3XM" aria-label="School or class code" autoCapitalize="characters" autoComplete="off" spellCheck={false} required minLength={6} />
          {err && <p className="form-err" role="alert">{err}</p>}
          <button className="btn primary" disabled={busy !== '' || code.replace(/-/g, '').length < 6}>{busy === 'join' ? 'Joining' : 'Join'}</button>
          <p className="faint" style={{ margin: 0, fontSize: '.84rem' }}>Got a printed card with a 10 letter code? Sign out and choose <b>School card</b> on the sign-in page instead.</p>
        </form>
        {!canRun ? (
          <div className="card stack org-locked">
            <div className="row" style={{ gap: 10 }}><span className="org-ico"><Lock /></span><div><h2 style={{ margin: 0 }}>Set up a school</h2><span className="faint">For teachers and school staff</span></div></div>
            <p className="muted" style={{ margin: 0 }}>Only teachers and school staff aged 18 or over can set up a school on Scientio. {profile?.role === 'student' ? 'As a student, join your school with the code your teacher gives you.' : 'Ask your school for a code to join instead.'}</p>
            <p className="faint" style={{ margin: 0, fontSize: '.84rem' }}>Is your age or role wrong? <Link to="/support">Ask Scientio to change it</Link>.</p>
          </div>
        ) : (
        <form className="card stack" onSubmit={make}>
          <div className="row" style={{ gap: 10 }}><span className="org-ico"><School /></span><div><h2 style={{ margin: 0 }}>Set up a school</h2><span className="faint">For teachers and school staff</span></div></div>
          <label className="fld"><span>School name</span><input className="input" required minLength={3} maxLength={80} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="Riverside Academy" /></label>
          <div className="row" style={{ gap: 10 }}>
            <label className="fld" style={{ flex: 1 }}><span>Town or city</span><input className="input" maxLength={60} value={f.city} onChange={e => setF({ ...f, city: e.target.value })} /></label>
            <label className="fld" style={{ flex: 1 }}><span>Country</span><input className="input" maxLength={60} value={f.country} onChange={e => setF({ ...f, country: e.target.value })} /></label>
          </div>
          <button className="btn" disabled={busy !== ''}>{busy === 'make' ? 'Setting up' : 'Set up school'}</button>
        </form>
        )}
      </div>
      <div className="org-explain">
        <div className="org-explain-badge"><VerifiedSchool /></div>
        <p>Scientio checks every school before it gets this badge. Students can trust that the teachers and work in a verified school are real. Teachers are checked too before they can set work.</p>
      </div>
    </div>
  )
}

/* ---------- a school ---------- */

type Tab = 'home' | 'classes' | 'people' | 'cards' | 'settings'

function OrgView({ mine, onChanged, onAdd }: { mine: MyOrg; onChanged: () => void; onAdd: () => void }) {
  const { profile } = useAuth()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const [org, setOrg] = useState<OrgT | null>(null)
  const [members, setMembers] = useState<Member[]>([])
  const [classes, setClasses] = useState<Klass[]>([])
  const owner = !!profile?.is_owner
  const staff = mine.role !== 'student' || owner
  const admin = mine.role === 'admin' || owner
  const tab = (sp.get('t') as Tab) || 'home'
  const setTab = (t: Tab) => setSp(p => { const n = new URLSearchParams(p); n.set('o', mine.id); n.set('t', t); n.delete('c'); return n })

  const reload = useCallback(async () => {
    try {
      const [o, m, c] = await Promise.all([getOrg(mine.id), getMembers(mine.id), getClasses(mine.id)])
      setOrg(o); setMembers(m); setClasses(c)
    } catch (e) { toast(errMsg(e), 'error') }
  }, [mine.id, toast])
  useEffect(() => { reload() }, [reload])

  if (!org) return <div className="skeleton" style={{ height: 300 }} />
  const students = members.filter(m => m.role === 'student').length
  const teachers = members.filter(m => m.role !== 'student').length

  async function ask() {
    try { await requestVerify(org!.id); toast('Sent. Scientio will check your school and add the badge.'); reload(); onChanged() } catch (e) { toast(errMsg(e), 'error') }
  }
  async function verify(v: boolean) {
    try { await verifyOrg(org!.id, v); toast(v ? 'Verified school badge given' : 'Badge removed'); reload(); onChanged() } catch (e) { toast(errMsg(e), 'error') }
  }
  async function leave() {
    if (!confirm(`Leave ${org!.name}? You will stop seeing its classes and work.`)) return
    const { error } = await supabase.rpc('edu_remove_member', { o: org!.id, u: profile!.id })
    if (error) return toast(errMsg(error), 'error')
    toast(`You left ${org!.name}`); setSp({}); onChanged()
  }

  const tabs: [Tab, string, typeof Users][] = [['home', 'Overview', Trophy], ['classes', 'Classes', BookOpen]]
  if (staff) tabs.push(['people', 'People', Users], ['cards', 'ID cards', IdCard])
  if (admin) tabs.push(['settings', 'Codes and details', Settings2])

  return (
    <>
      <header className="org-head" style={{ ['--org' as string]: org.accent }}>
        <Crest name={org.name} accent={org.accent} size={64} />
        <div className="org-head-main">
          <div className="org-title-row">
            <h1>{org.name}</h1>
            {org.verified && <VerifiedSchool />}
          </div>
          <div className="org-meta">
            <span>{[org.city, org.country].filter(Boolean).join(', ') || 'School'}, {students} student{students === 1 ? '' : 's'} and {teachers} staff</span>
            <span className="chip">{mine.visitor ? 'Viewing as Scientio' : ROLE_NAME[mine.role]}</span>
          </div>
          {!org.verified && (
            <div className="org-unverified">
              <Clock size={15} />
              {org.verify_requested_at ? 'Waiting for Scientio to check this school.' : 'Not verified yet.'}
              {admin && !org.verify_requested_at && mine.role === 'admin' && <button className="btn sm" onClick={ask}><BadgeCheck /> Ask for the Verified school badge</button>}
            </div>
          )}
        </div>
        <div className="org-head-actions">
          {owner && <button className={`btn sm ${org.verified ? 'ghost' : 'primary'}`} onClick={() => verify(!org.verified)}>{org.verified ? 'Remove badge' : 'Give Verified badge'}</button>}
          <button className="btn sm ghost" onClick={onAdd}><Plus /> Join or set up another</button>
          {mine.role !== 'admin' && !mine.visitor && <button className="btn sm ghost" onClick={leave} title="Leave this school"><LogOut /></button>}
        </div>
      </header>

      <div className="tabs org-tabs">
        {tabs.map(([k, l, I]) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}><I size={15} /> {l}</button>)}
      </div>

      {tab === 'home' && <Overview org={org} role={mine.role} staff={staff} classes={classes} members={members} />}
      {tab === 'classes' && <Classes org={org} staff={staff} classes={classes} members={members} reload={reload} />}
      {tab === 'people' && staff && <People org={org} admin={admin} owner={owner} members={members} reload={reload} />}
      {tab === 'cards' && staff && <Cards org={org} classes={classes} />}
      {tab === 'settings' && admin && <OrgSettings org={org} reload={() => { reload(); onChanged() }} />}
    </>
  )
}

/* ---------- overview: work + league ---------- */

function Overview({ org, role, staff, classes, members }: { org: OrgT; role: Role; staff: boolean; classes: Klass[]; members: Member[] }) {
  const { profile } = useAuth()
  const [work, setWork] = useState<Assignment[] | null>(null)
  useEffect(() => { myAssignments().then(a => setWork(a.filter(x => x.org === org.name))).catch(() => setWork([])) }, [org.name])
  const mineClasses = classes.filter(c => c.teacher_id === profile?.id)
  return (
    <div className="org-grid">
      <div className="stack" style={{ gap: 18 }}>
        {role === 'student' ? (
          <section className="card stack">
            <h2 style={{ margin: 0 }}>Work from your teachers</h2>
            {work === null ? <div className="skeleton" style={{ height: 80 }} /> : work.length === 0
              ? <p className="muted" style={{ margin: 0 }}>Nothing set right now. When a teacher gives your class something, it shows here and on your Home list.</p>
              : <WorkList items={work} />}
          </section>
        ) : (
          <section className="card stack">
            <h2 style={{ margin: 0 }}>Your classes</h2>
            {mineClasses.length === 0 ? <p className="muted" style={{ margin: 0 }}>You have no classes yet. Make one in the Classes tab, then share its code or print ID cards.</p> : (
              <div className="org-class-list">
                {mineClasses.map(c => <ClassLink key={c.id} c={c} orgId={org.id} />)}
              </div>
            )}
            <p className="faint" style={{ margin: 0 }}>{plural(members.filter(m => m.role === 'student').length, 'student')} in the school, {plural(classes.length, 'class', 'classes')}.</p>
          </section>
        )}
        {staff && !profile?.teacher_verified && !profile?.is_owner && (
          <section className="card org-note">
            <BadgeCheck color="var(--blue-check)" />
            <div><b>Get checked as a teacher</b><p className="muted" style={{ margin: '2px 0 8px' }}>Scientio checks every teacher before they can give work to students. It usually takes a day.</p>
              <Link to="/settings?tab=badges" className="btn sm">Ask for a check</Link></div>
          </section>
        )}
      </div>
      <League orgId={org.id} title={`This week at ${org.name}`} />
    </div>
  )
}

function ClassLink({ c, orgId }: { c: Klass; orgId: string }) {
  return (
    <Link to={`/org?o=${orgId}&t=classes&c=${c.id}`} className="org-class" viewTransition>
      <span className="org-class-ico"><BookOpen size={18} /></span>
      <span><b>{c.name}</b><span className="faint">{c.subject || 'Any subject'}</span></span>
      <ChevronRight size={16} className="faint" />
    </Link>
  )
}

function WorkList({ items, compact }: { items: Assignment[]; compact?: boolean }) {
  return (
    <ol className="worklist">
      {items.map(a => {
        const due = a.due_at ? new Date(a.due_at) : null
        const late = due && due.getTime() < Date.now()
        return (
          <li key={a.id}>
            <Link to={`/r/${a.resource_id}`} viewTransition>
              <b>{a.title}</b>
              <span className="faint">{a.class}{a.teacher ? `, from ${a.teacher}` : ''}</span>
              {!compact && a.note && <span className="worklist-note">{a.note}</span>}
            </Link>
            {due && <span className={`chip ${late ? 'danger' : 'warn'}`}><CalendarClock /> {late ? 'Was due' : 'Due'} {due.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>}
          </li>
        )
      })}
    </ol>
  )
}

export function League({ orgId, classId, title }: { orgId: string; classId?: string; title: string }) {
  const { profile } = useAuth()
  const [rows, setRows] = useState<LeagueRow[] | null>(null)
  useEffect(() => { league(orgId, classId).then(setRows).catch(() => setRows([])) }, [orgId, classId])
  const now = new Date()
  const daysLeft = 7 - ((now.getDay() + 6) % 7)
  const top = rows?.[0]?.xp || 1
  const meIdx = rows?.findIndex(r => r.id === profile?.id) ?? -1
  const shown = rows ? rows.slice(0, 10) : []
  return (
    <section className="card league">
      <div className="league-head">
        <div><h2 style={{ margin: 0 }}>{title}</h2><span className="faint">Students only. Starts again in {daysLeft} day{daysLeft === 1 ? '' : 's'}.</span></div>
        <Trophy className="league-cup" />
      </div>
      {rows === null ? <div className="skeleton" style={{ height: 160 }} /> : rows.length === 0 ? (
        <p className="muted" style={{ margin: 0 }}>No students yet. The league fills up as students join and earn XP.</p>
      ) : (
        <ol className="league-list">
          {shown.map((r, i) => <LeagueItem key={r.id} r={r} i={i} top={top} me={r.id === profile?.id} />)}
          {meIdx >= 10 && <><li className="league-gap" aria-hidden /><LeagueItem r={rows[meIdx]} i={meIdx} top={top} me /></>}
        </ol>
      )}
    </section>
  )
}
function LeagueItem({ r, i, top, me }: { r: LeagueRow; i: number; top: number; me: boolean }) {
  return (
    <li className={`${me ? 'me' : ''} ${i < 3 && r.xp > 0 ? `p${i + 1}` : ''}`}>
      <span className="league-rank">{i + 1}</span>
      <Avatar url={r.avatar} name={r.name} size={28} />
      <span className="league-name">{r.name}{me && <em> (you)</em>}</span>
      <span className="league-bar"><i style={{ width: `${Math.max(2, (r.xp / top) * 100)}%` }} /></span>
      <b className="league-xp">{r.xp}</b>
    </li>
  )
}

/* ---------- classes ---------- */

function Classes({ org, staff, classes, members, reload }: { org: OrgT; staff: boolean; classes: Klass[]; members: Member[]; reload: () => void }) {
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const { profile } = useAuth()
  const open = classes.find(c => c.id === sp.get('c'))
  const [mineIds, setMineIds] = useState<string[] | null>(null)
  const [f, setF] = useState({ name: '', subject: '' })
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (staff || !profile) return
    supabase.from('edu_class_members').select('class_id').eq('user_id', profile.id).then(({ data }) => setMineIds((data ?? []).map(r => r.class_id as string)))
  }, [staff, profile])

  if (open) return <ClassPanel org={org} k={open} staff={staff} members={members} onBack={() => setSp(p => { const n = new URLSearchParams(p); n.delete('c'); return n })} />
  const list = staff ? classes : classes.filter(c => mineIds?.includes(c.id))

  async function make(e: FormEvent) {
    e.preventDefault(); setBusy(true)
    try { const id = await createClass(org.id, f.name, f.subject); setF({ name: '', subject: '' }); await reload(); setSp(p => { const n = new URLSearchParams(p); n.set('c', id); return n }) }
    catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      {staff && (
        <form className="card org-newclass" onSubmit={make}>
          <input className="input" required maxLength={60} placeholder="Class name, e.g. 9X Science" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} aria-label="Class name" />
          <select className="input" value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} aria-label="Subject">
            <option value="">Any subject</option>
            {SUBJECTS.map(s => <option key={s}>{s}</option>)}
          </select>
          <button className="btn primary" disabled={busy}><Plus /> New class</button>
        </form>
      )}
      {list.length === 0 ? (
        <div className="empty">{staff ? 'No classes yet. Make the first one above.' : 'You are not in a class yet. Ask your teacher for the class code and enter it on this page.'}</div>
      ) : (
        <div className="org-class-grid">
          {list.map(c => {
            const t = members.find(m => m.user_id === c.teacher_id)?.profile
            return (
              <button key={c.id} className="card org-class-card" onClick={() => setSp(p => { const n = new URLSearchParams(p); n.set('c', c.id); return n })}>
                <span className="org-class-ico"><BookOpen size={18} /></span>
                <b>{c.name}</b>
                <span className="faint">{c.subject || 'Any subject'}{t ? `, ${t.display_name}` : ''}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ClassPanel({ org, k, staff, members, onBack }: { org: OrgT; k: Klass; staff: boolean; members: Member[]; onBack: () => void }) {
  const toast = useToast()
  const { profile } = useAuth()
  const [ids, setIds] = useState<string[]>([])
  const [work, setWork] = useState<Awaited<ReturnType<typeof getClassWork>>>([])
  const [code, setCode] = useState<string | null>(null)
  const [mineRes, setMineRes] = useState<{ id: string; title: string; subject: string }[]>([])
  const [g, setG] = useState({ resource: '', note: '', due: '' })
  const [busy, setBusy] = useState(false)
  const canGive = !!profile && (profile.teacher_verified || profile.is_owner)

  const load = useCallback(() => {
    getClassMembers(k.id).then(setIds).catch(() => {})
    getClassWork(k.id).then(setWork).catch(() => {})
  }, [k.id])
  useEffect(() => {
    load()
    if (staff) {
      orgCodes(org.id).then(c => setCode(c.classes[k.id] ?? null)).catch(() => {})
      if (profile) supabase.from('edu_resources').select('id, title, subject').eq('author_id', profile.id).order('updated_at', { ascending: false }).limit(200)
        .then(({ data }) => setMineRes((data ?? []) as never))
    }
  }, [load, staff, org.id, k.id, profile])

  const people = ids.map(id => members.find(m => m.user_id === id)).filter(Boolean) as Member[]
  const studentsHere = people.filter(p => p.role === 'student')
  const notIn = members.filter(m => m.role === 'student' && !ids.includes(m.user_id))

  async function give(e: FormEvent) {
    e.preventDefault(); if (!g.resource) return; setBusy(true)
    try {
      await assign(k.id, g.resource, g.note, g.due ? new Date(g.due + 'T17:00:00').toISOString() : null)
      toast('Work given to the class'); setG({ resource: '', note: '', due: '' }); load()
    } catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  async function unassign(id: string) {
    const { error } = await supabase.from('edu_assignments').delete().eq('id', id)
    if (error) return toast(errMsg(error), 'error')
    load()
  }
  async function add(u: string) {
    const { error } = await supabase.rpc('edu_add_to_class', { k: k.id, u })
    if (error) return toast(errMsg(error), 'error')
    load()
  }
  async function removeFrom(u: string) {
    const { error } = await supabase.from('edu_class_members').delete().eq('class_id', k.id).eq('user_id', u)
    if (error) return toast(errMsg(error), 'error')
    load()
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="row between wrap" style={{ gap: 10 }}>
        <button className="btn ghost sm" onClick={onBack}><ArrowLeft /> All classes</button>
        {staff && code && <CodeChip label="Class code" code={code} />}
      </div>
      <div><h2 style={{ margin: 0, fontSize: '1.6rem' }}>{k.name}</h2><span className="muted">{k.subject || 'Any subject'}, {studentsHere.length} student{studentsHere.length === 1 ? '' : 's'}</span></div>
      <div className="org-grid">
        <div className="stack" style={{ gap: 16 }}>
          {staff && (
            canGive ? (
              <form className="card stack" onSubmit={give}>
                <h3 style={{ margin: 0 }}>Give work</h3>
                {mineRes.length === 0 ? <p className="muted" style={{ margin: 0 }}>Make a resource first, then give it to this class. <Link to="/create">Make one</Link></p> : <>
                  <select className="input" required value={g.resource} onChange={e => setG({ ...g, resource: e.target.value })} aria-label="Resource">
                    <option value="">Choose one of your resources</option>
                    {mineRes.map(r => <option key={r.id} value={r.id}>{r.title} ({r.subject})</option>)}
                  </select>
                  <input className="input" maxLength={400} placeholder="A note for the class (optional)" value={g.note} onChange={e => setG({ ...g, note: e.target.value })} aria-label="Note" />
                  <div className="row wrap" style={{ gap: 10 }}>
                    <label className="fld" style={{ flex: 1, minWidth: 160 }}><span>Due (optional)</span><input type="date" className="input" value={g.due} min={new Date().toISOString().slice(0, 10)} onChange={e => setG({ ...g, due: e.target.value })} /></label>
                    <button className="btn primary" style={{ alignSelf: 'flex-end' }} disabled={busy || !g.resource}>{busy ? 'Giving' : 'Give to class'}</button>
                  </div>
                  <p className="faint" style={{ margin: 0, fontSize: '.84rem' }}>Private resources become visible to this class only.</p>
                </>}
              </form>
            ) : (
              <div className="card org-note"><BadgeCheck color="var(--blue-check)" /><div><b>Waiting for your teacher check</b><p className="muted" style={{ margin: '2px 0 8px' }}>Once Scientio has checked you, you can give your resources to this class.</p><Link to="/settings?tab=badges" className="btn sm">Ask for a check</Link></div></div>
            )
          )}
          <section className="card stack">
            <h3 style={{ margin: 0 }}>Work set</h3>
            {work.length === 0 ? <p className="muted" style={{ margin: 0 }}>Nothing set yet.</p> : (
              <ol className="worklist">
                {work.map(w => w.resource && (
                  <li key={w.id}>
                    <Link to={`/r/${w.resource.id}`} viewTransition><b>{w.resource.title}</b><span className="faint">{w.resource.subject}</span>{w.note && <span className="worklist-note">{w.note}</span>}</Link>
                    {w.due_at && <span className="chip warn"><CalendarClock /> {new Date(w.due_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>}
                    {staff && <button className="icon-btn" onClick={() => unassign(w.id)} title="Take back" aria-label={`Take back ${w.resource.title}`}><Trash2 size={16} /></button>}
                  </li>
                ))}
              </ol>
            )}
          </section>
          {staff && (
            <section className="card stack">
              <h3 style={{ margin: 0 }}>Students</h3>
              {studentsHere.length === 0 ? <p className="muted" style={{ margin: 0 }}>No students yet. Share the class code, or print ID cards for this class.</p> : (
                <ul className="people">
                  {studentsHere.map(m => (
                    <li key={m.user_id}><Avatar url={m.profile?.avatar_url} name={m.profile?.display_name} size={30} /><span>{m.profile?.display_name}</span>
                      <button className="icon-btn" onClick={() => removeFrom(m.user_id)} title="Remove from class" aria-label={`Remove ${m.profile?.display_name}`}><Trash2 size={15} /></button></li>
                  ))}
                </ul>
              )}
              {notIn.length > 0 && (
                <select className="input" value="" onChange={e => e.target.value && add(e.target.value)} aria-label="Add a student from the school">
                  <option value="">Add a student from the school</option>
                  {notIn.map(m => <option key={m.user_id} value={m.user_id}>{m.profile?.display_name}</option>)}
                </select>
              )}
            </section>
          )}
        </div>
        <League orgId={org.id} classId={k.id} title={`${k.name} league`} />
      </div>
    </div>
  )
}

function CodeChip({ label, code, onNew }: { label: string; code: string; onNew?: () => void }) {
  const toast = useToast()
  return (
    <span className="codechip">
      <span className="faint">{label}</span>
      <b>{code}</b>
      <button className="icon-btn" onClick={() => { navigator.clipboard?.writeText(code); toast('Code copied') }} title="Copy" aria-label={`Copy ${label}`}><Copy size={15} /></button>
      {onNew && <button className="icon-btn" onClick={onNew} title="Make a new code" aria-label={`New ${label}`}><RefreshCw size={15} /></button>}
    </span>
  )
}

/* ---------- people ---------- */

function People({ org, admin, owner, members, reload }: { org: OrgT; admin: boolean; owner: boolean; members: Member[]; reload: () => void }) {
  const toast = useToast()
  const { profile } = useAuth()
  const [q, setQ] = useState('')
  const groups: Role[] = ['admin', 'teacher', 'student']
  async function change(u: string, r: Role) {
    try { await setRole(org.id, u, r); toast('Role changed'); reload() } catch (e) { toast(errMsg(e), 'error') }
  }
  async function remove(m: Member) {
    if (!confirm(`Remove ${m.profile?.display_name} from ${org.name}?`)) return
    const { error } = await supabase.rpc('edu_remove_member', { o: org.id, u: m.user_id })
    if (error) return toast(errMsg(error), 'error')
    reload()
  }
  async function verifyTeacher(m: Member, v: boolean) {
    const { error } = await supabase.rpc('edu_verify_teacher', { u: m.user_id, v })
    if (error) return toast(errMsg(error), 'error')
    toast(v ? 'Teacher checked' : 'Check removed'); reload()
  }
  const match = (m: Member) => !q || (m.profile?.display_name ?? '').toLowerCase().includes(q.toLowerCase())
  return (
    <div className="stack" style={{ gap: 14 }}>
      <input className="input" style={{ maxWidth: 320 }} placeholder="Find someone" value={q} onChange={e => setQ(e.target.value)} aria-label="Find someone" />
      {groups.map(g => {
        const list = members.filter(m => m.role === g && match(m))
        if (!list.length) return null
        return (
          <section key={g} className="card stack">
            <h3 style={{ margin: 0 }}>{g === 'admin' ? 'School admins' : g === 'teacher' ? 'Teachers' : 'Students'} <span className="faint">({list.length})</span></h3>
            <ul className="people">
              {list.map(m => (
                <li key={m.user_id}>
                  <Avatar url={m.profile?.avatar_url} name={m.profile?.display_name} size={32} />
                  <span>{m.profile?.display_name}{m.user_id === profile?.id && <em className="faint"> (you)</em>}
                    {g !== 'student' && (m.profile?.teacher_verified ? <span className="badge-pill teacher sm"><Check size={12} /> Checked teacher</span> : <span className="faint" style={{ fontSize: '.8rem' }}> Not checked yet</span>)}</span>
                  <span className="people-actions">
                    {owner && g !== 'student' && <button className="btn sm ghost" onClick={() => verifyTeacher(m, !m.profile?.teacher_verified)}>{m.profile?.teacher_verified ? 'Uncheck' : 'Check teacher'}</button>}
                    {admin && m.user_id !== profile?.id && (
                      <select className="input sm" value={m.role} onChange={e => change(m.user_id, e.target.value as Role)} aria-label={`Role for ${m.profile?.display_name}`}>
                        <option value="student">Student</option><option value="teacher">Teacher</option><option value="admin">Admin</option>
                      </select>
                    )}
                    {admin && m.user_id !== profile?.id && <button className="icon-btn" onClick={() => remove(m)} title="Remove from school" aria-label={`Remove ${m.profile?.display_name}`}><Trash2 size={15} /></button>}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

/* ---------- printed ID cards ---------- */

function Cards({ org, classes }: { org: OrgT; classes: Klass[] }) {
  const toast = useToast()
  const [seats, setSeats] = useState<Seat[] | null>(null)
  const [names, setNames] = useState('')
  const [klass, setKlass] = useState(classes[0]?.id ?? '')
  const [busy, setBusy] = useState(false)
  const [filter, setFilter] = useState('')
  const [printing, setPrinting] = useState<Seat[] | null>(null)
  const load = useCallback(() => getSeats(org.id).then(setSeats).catch(e => { toast(errMsg(e), 'error'); setSeats([]) }), [org.id, toast])
  useEffect(() => { load() }, [load])
  const list = names.split(/\n|,/).map(s => s.trim()).filter(Boolean)
  const shown = (seats ?? []).filter(s => !filter || s.class_id === filter)

  async function make(e: FormEvent) {
    e.preventDefault(); if (!list.length) return; setBusy(true)
    try { const made = await makeSeats(org.id, klass || null, list); setNames(''); await load(); toast(`${made.length} card${made.length === 1 ? '' : 's'} ready to print`); setPrinting(made) }
    catch (e) { toast(errMsg(e), 'error') } finally { setBusy(false) }
  }
  async function newCode(s: Seat) {
    if (!confirm(`Make a new code for ${s.full_name}? Their old card stops working.`)) return
    try { await newSeatCode(s.id); load() } catch (e) { toast(errMsg(e), 'error') }
  }
  async function toggle(s: Seat) {
    const { error } = await supabase.from('edu_seats').update({ revoked: !s.revoked }).eq('id', s.id)
    if (error) return toast(errMsg(error), 'error')
    load()
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="org-grid">
        <form className="card stack" onSubmit={make}>
          <h3 style={{ margin: 0 }}>Make ID cards</h3>
          <p className="muted" style={{ margin: 0 }}>Type one student name per line. Each student gets a card with a QR code and a 10 letter code. They sign in with it, no email or password needed.</p>
          <textarea className="input" rows={6} value={names} onChange={e => setNames(e.target.value)} placeholder={'Amira Hassan\nLeo Martins\nPriya Shah'} aria-label="Student names" />
          <div className="row wrap" style={{ gap: 10 }}>
            <select className="input" style={{ flex: 1, minWidth: 160 }} value={klass} onChange={e => setKlass(e.target.value)} aria-label="Put them in a class">
              <option value="">No class</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button className="btn primary" disabled={busy || !list.length}><IdCard /> {busy ? 'Making' : `Make ${list.length || ''} card${list.length === 1 ? '' : 's'}`}</button>
          </div>
        </form>
        <div className="idcard-preview">
          <PrintCard seat={{ id: 'x', org_id: org.id, class_id: klass || null, full_name: list[0] || 'Amira Hassan', code: 'K7Q3XM2PLA', user_id: null, created_at: '', last_used_at: null, revoked: false }}
            org={org} className={classes.find(c => c.id === klass)?.name} sample />
          <span className="faint" style={{ fontSize: '.84rem' }}>Credit card size. Prints 10 to an A4 page.</span>
        </div>
      </div>

      <section className="card stack">
        <div className="row between wrap" style={{ gap: 10 }}>
          <h3 style={{ margin: 0 }}>Cards <span className="faint">({shown.length})</span></h3>
          <div className="row" style={{ gap: 8 }}>
            <select className="input sm" value={filter} onChange={e => setFilter(e.target.value)} aria-label="Filter by class">
              <option value="">All classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <button className="btn sm" disabled={!shown.some(s => !s.revoked)} onClick={() => setPrinting(shown.filter(s => !s.revoked))}><Printer /> Print</button>
          </div>
        </div>
        {seats === null ? <div className="skeleton" style={{ height: 120 }} /> : shown.length === 0 ? <p className="muted" style={{ margin: 0 }}>No cards yet.</p> : (
          <div className="table-wrap">
            <table className="seats">
              <thead><tr><th>Student</th><th>Class</th><th>Code</th><th>Status</th><th /></tr></thead>
              <tbody>
                {shown.map(s => (
                  <tr key={s.id} className={s.revoked ? 'off' : ''}>
                    <td><b>{s.full_name}</b></td>
                    <td>{classes.find(c => c.id === s.class_id)?.name ?? <span className="faint">None</span>}</td>
                    <td><code className="seat-code">{fmtCard(s.code)}</code></td>
                    <td>{s.revoked ? <span className="chip danger">Turned off</span> : s.last_used_at ? <span className="chip success">Signed in {new Date(s.last_used_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span> : <span className="chip">Not used yet</span>}</td>
                    <td className="seat-actions">
                      <button className="icon-btn" onClick={() => setPrinting([s])} title="Print this card" aria-label={`Print card for ${s.full_name}`}><Printer size={15} /></button>
                      <button className="icon-btn" onClick={() => newCode(s)} title="New code (lost card)" aria-label={`New code for ${s.full_name}`}><RefreshCw size={15} /></button>
                      <button className="icon-btn" onClick={() => toggle(s)} title={s.revoked ? 'Turn on' : 'Turn off'} aria-label={`${s.revoked ? 'Turn on' : 'Turn off'} card for ${s.full_name}`}><Power size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {printing && <PrintSheet seats={printing} org={org} classes={classes} onClose={() => setPrinting(null)} />}
    </div>
  )
}

function PrintCard({ seat, org, className, sample }: { seat: Seat; org: OrgT; className?: string; sample?: boolean }) {
  const [qr, setQr] = useState('')
  useEffect(() => {
    QRCode.toDataURL(cardLink(seat.code), { margin: 0, width: 220, errorCorrectionLevel: 'M', color: { dark: '#14204a', light: '#ffffff' } }).then(setQr).catch(() => {})
  }, [seat.code])
  return (
    <div className={`pcard ${sample ? 'sample' : ''}`} style={{ ['--org' as string]: org.accent }}>
      <div className="pcard-top">
        <Crest name={org.name} accent={org.accent} size={26} />
        <span className="pcard-school">{org.name}</span>
        {org.verified && <SchoolSeal size={16} />}
      </div>
      <div className="pcard-body">
        <div className="pcard-who">
          <span className="pcard-label">Student</span>
          <b className="pcard-name">{seat.full_name}</b>
          {className && <span className="pcard-class">{className}</span>}
          <span className="pcard-label" style={{ marginTop: 'auto' }}>Sign-in code</span>
          <b className="pcard-code">{fmtCard(seat.code)}</b>
        </div>
        {qr ? <img className="pcard-qr" src={qr} alt="" /> : <span className="pcard-qr" />}
      </div>
      <div className="pcard-foot">scientio.web.app <span>Scan or type the code on the sign-in page</span></div>
    </div>
  )
}

function PrintSheet({ seats, org, classes, onClose }: { seats: Seat[]; org: OrgT; classes: Klass[]; onClose: () => void }) {
  const [ready, setReady] = useState(false)
  useEffect(() => {
    document.body.classList.add('printing-cards')
    const t = setTimeout(() => setReady(true), 500)
    return () => { clearTimeout(t); document.body.classList.remove('printing-cards') }
  }, [])
  const pages = useMemo(() => { const p: Seat[][] = []; for (let i = 0; i < seats.length; i += 10) p.push(seats.slice(i, i + 10)); return p }, [seats])
  return createPortal(
    <div className="print-wrap" role="dialog" aria-label="Print ID cards">
      <div className="print-bar no-print">
        <b>{seats.length} card{seats.length === 1 ? '' : 's'}</b>
        <span className="faint">Print on A4 at 100% size, then cut along the lines.</span>
        <button className="btn primary" disabled={!ready} onClick={() => window.print()}><Printer /> Print</button>
        <button className="btn ghost" onClick={onClose}>Close</button>
      </div>
      <div className="print-pages">
        {pages.map((p, i) => (
          <div className="print-page" key={i}>
            {p.map(s => <PrintCard key={s.id} seat={s} org={org} className={classes.find(c => c.id === s.class_id)?.name} />)}
          </div>
        ))}
      </div>
    </div>,
    document.body,
  )
}

/* ---------- admin settings ---------- */

function OrgSettings({ org, reload }: { org: OrgT; reload: () => void }) {
  const toast = useToast()
  const [codes, setCodes] = useState<{ student: string; staff: string | null } | null>(null)
  const [f, setF] = useState({ name: org.name, city: org.city ?? '', country: org.country ?? '', website: org.website ?? '', about: org.about ?? '', accent: org.accent })
  const loadCodes = useCallback(() => orgCodes(org.id).then(setCodes).catch(e => toast(errMsg(e), 'error')), [org.id, toast])
  useEffect(() => { loadCodes() }, [loadCodes])
  async function fresh(which: 'student' | 'staff') {
    if (!confirm(`Make a new ${which} code? The old one stops working. People already in the school stay in.`)) return
    try { await newOrgCode(org.id, which); loadCodes() } catch (e) { toast(errMsg(e), 'error') }
  }
  async function save(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.from('edu_orgs').update({ ...f, city: f.city || null, country: f.country || null, website: f.website || null, about: f.about || null }).eq('id', org.id)
    if (error) return toast(errMsg(error), 'error')
    toast('Saved'); reload()
  }
  const ACCENTS = ['#22336b', '#7a2335', '#1f5f4a', '#6b3fa0', '#a0522d', '#2a5d8f', '#3a3a3a']
  return (
    <div className="org-grid">
      <section className="card stack">
        <h3 style={{ margin: 0 }}>Join codes</h3>
        <p className="muted" style={{ margin: 0 }}>Students join with the student code. Give the staff code only to teachers: it makes them a teacher in this school.</p>
        {codes ? <>
          <CodeChip label="Student code" code={codes.student} onNew={() => fresh('student')} />
          {codes.staff && <CodeChip label="Staff code" code={codes.staff} onNew={() => fresh('staff')} />}
        </> : <div className="skeleton" style={{ height: 80 }} />}
      </section>
      <form className="card stack" onSubmit={save}>
        <h3 style={{ margin: 0 }}>School details</h3>
        <label className="fld"><span>Name</span><input className="input" required minLength={3} maxLength={80} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} /></label>
        <div className="row" style={{ gap: 10 }}>
          <label className="fld" style={{ flex: 1 }}><span>Town or city</span><input className="input" maxLength={60} value={f.city} onChange={e => setF({ ...f, city: e.target.value })} /></label>
          <label className="fld" style={{ flex: 1 }}><span>Country</span><input className="input" maxLength={60} value={f.country} onChange={e => setF({ ...f, country: e.target.value })} /></label>
        </div>
        <label className="fld"><span>Website</span><input className="input" type="url" maxLength={200} value={f.website} onChange={e => setF({ ...f, website: e.target.value })} placeholder="https://" /></label>
        <label className="fld"><span>About</span><textarea className="input" rows={3} maxLength={600} value={f.about} onChange={e => setF({ ...f, about: e.target.value })} /></label>
        <div className="fld"><span>School colour</span>
          <div className="row" style={{ gap: 8 }}>{ACCENTS.map(a => <button type="button" key={a} className={`swatch ${f.accent === a ? 'on' : ''}`} style={{ background: a }} onClick={() => setF({ ...f, accent: a })} aria-label={`Colour ${a}`} />)}</div>
        </div>
        <button className="btn primary" style={{ alignSelf: 'flex-start' }}>Save</button>
      </form>
    </div>
  )
}
