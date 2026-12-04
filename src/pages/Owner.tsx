import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldCheck, Check, X, Search, Clock, Zap } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { fetchResources } from '../lib/api'
import type { Profile, Resource } from '../lib/types'
import { Avatar } from '../components/Avatar'
import { NameBadges } from '../components/Badges'
import { useToast } from '../components/Toast'
import { VerifiedSchool, Crest } from '../components/OrgBadge'
import { verifyOrg } from '../lib/orgs'

type Tab = 'review' | 'verify' | 'schools' | 'people' | 'support'

export default function Owner() {
  const [tab, setTab] = useState<Tab>('review')
  return (
    <div className="stack" style={{ gap: 18 }}>
      <div><h1><ShieldCheck size={26} style={{ verticalAlign: -4, color: 'var(--founder-2)' }} /> Owner console</h1>
        <p className="muted">Only the founder account can see this page. Every action is re-checked by the database (and requires your authenticator code if 2FA is on).</p></div>
      <div className="tabs" style={{ alignSelf: 'flex-start' }}>
        <button className={tab === 'review' ? 'on' : ''} onClick={() => setTab('review')}>Review queue</button>
        <button className={tab === 'verify' ? 'on' : ''} onClick={() => setTab('verify')}>Verification</button>
        <button className={tab === 'schools' ? 'on' : ''} onClick={() => setTab('schools')}>Schools</button>
        <button className={tab === 'people' ? 'on' : ''} onClick={() => setTab('people')}>People & badges</button>
        <button className={tab === 'support' ? 'on' : ''} onClick={() => setTab('support')}>Support inbox</button>
      </div>
      {tab === 'review' && <ReviewQueue />}
      {tab === 'verify' && <Verify />}
      {tab === 'schools' && <Schools />}
      {tab === 'people' && <People />}
      {tab === 'support' && <Inbox />}
    </div>
  )
}

function ReviewQueue() {
  const toast = useToast()
  const [items, setItems] = useState<Resource[] | null>(null)
  const [notes, setNotes] = useState<Record<string, string>>({})
  const load = () => fetchResources(q => q.eq('status', 'pending').eq('visibility', 'public').order('review_due_at', { ascending: true }).limit(100)).then(setItems)
  useEffect(() => { load() }, [])
  async function act(id: string, approve: boolean) {
    const { error } = await supabase.rpc('edu_review_resource', { rid: id, approve, note: notes[id] ?? '' })
    if (error) return toast(errMsg(error), 'error')
    toast(approve ? 'Approved & published' : 'Sent back with your note'); load()
  }
  if (!items) return <div className="spinner" />
  if (!items.length) return <div className="empty"><Check /><div>Queue is clear.</div></div>
  return (
    <div className="stack">
      {items.map(r => {
        const due = r.review_due_at ? new Date(r.review_due_at) : null
        const late = due && due < new Date()
        return (
          <div key={r.id} className="card stack" style={{ gap: 10 }}>
            <div className="row between wrap">
              <Link to={`/r/${r.id}`}><h3 style={{ margin: 0 }}>{r.title}</h3></Link>
              <div className="row" style={{ gap: 6 }}>
                {r.author?.go_plus && <span className="chip primary"><Zap /> Go+</span>}
                <span className={`chip ${late ? 'danger' : 'warn'}`}><Clock /> Due {due?.toLocaleDateString()}</span>
              </div>
            </div>
            <div className="row faint" style={{ gap: 6 }}>{r.author && <><Avatar url={r.author.avatar_url} name={r.author.display_name} size={20} />{r.author.display_name}<NameBadges p={r.author} size={13} /></>}<span>{r.subject}, {r.files.length} files</span></div>
            {r.summary && <div className="muted">{r.summary}</div>}
            <div className="row wrap">
              <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder="Note to the author (shown if rejected)" value={notes[r.id] ?? ''} onChange={e => setNotes({ ...notes, [r.id]: e.target.value })} />
              <button className="btn primary" onClick={() => act(r.id, true)}><Check /> Approve</button>
              <button className="btn danger" onClick={() => act(r.id, false)}><X /> Reject</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function Verify() {
  const toast = useToast()
  const [items, setItems] = useState<{ id: string; evidence: string; created_at: string; status: string; who: Profile }[] | null>(null)
  const load = () => supabase.from('edu_verification_requests').select('*, who:edu_profiles(*)').eq('status', 'pending').order('created_at').then(({ data }) => setItems((data ?? []) as never))
  useEffect(() => { load() }, [])
  async function act(id: string, approve: boolean) {
    const { error } = await supabase.rpc('edu_review_verification', { req: id, approve })
    if (error) return toast(errMsg(error), 'error')
    toast(approve ? 'Teacher verified ✓' : 'Request declined'); load()
  }
  if (!items) return <div className="spinner" />
  if (!items.length) return <div className="empty"><Check /><div>No pending verification requests.</div></div>
  return <div className="stack">{items.map(v => (
    <div key={v.id} className="card stack" style={{ gap: 10 }}>
      <Link to={`/u/${v.who.id}`} className="row" style={{ color: 'var(--text)', gap: 8 }}><Avatar url={v.who.avatar_url} name={v.who.display_name} size={30} /><b>{v.who.display_name}</b><span className="faint">{v.who.school}</span></Link>
      <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{v.evidence}</p>
      <div className="row"><button className="btn primary" onClick={() => act(v.id, true)}><Check /> Give blue check</button><button className="btn danger" onClick={() => act(v.id, false)}><X /> Decline</button></div>
    </div>
  ))}</div>
}

function People() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [list, setList] = useState<Profile[]>([])
  const load = () => {
    let x = supabase.from('edu_profiles').select('*').order('created_at', { ascending: false }).limit(50)
    const t = q.trim().replace(/[%,()]/g, ' ')
    if (t) x = x.or(`display_name.ilike.%${t}%,username.ilike.%${t}%,school.ilike.%${t}%`)
    x.then(({ data }) => setList((data ?? []) as Profile[]))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const h = setTimeout(load, 200); return () => clearTimeout(h) }, [q])
  async function set(p: Profile, patch: Partial<Pick<Profile, 'teacher_verified' | 'creator_verified' | 'go_plus'>>) {
    const n = { ...p, ...patch }
    const { error } = await supabase.rpc('edu_set_badges', { target: p.id, teacher: n.teacher_verified, creator: n.creator_verified, goplus: n.go_plus })
    if (error) return toast(errMsg(error), 'error')
    toast('Updated'); load()
  }
  return (
    <div className="stack">
      <div className="row" style={{ position: 'relative' }}><Search size={18} style={{ position: 'absolute', left: 12, color: 'var(--text-3)' }} /><input className="input" style={{ paddingLeft: 38 }} placeholder="Search people" value={q} onChange={e => setQ(e.target.value)} /></div>
      {list.map(p => (
        <div key={p.id} className="card row wrap between" style={{ padding: 14 }}>
          <Link to={`/u/${p.id}`} className="row" style={{ color: 'var(--text)', gap: 10, minWidth: 200 }}><Avatar url={p.avatar_url} name={p.display_name} size={34} /><div><div className="row" style={{ gap: 4, fontWeight: 700 }}>{p.display_name}<NameBadges p={p} size={14} /></div><div className="faint">{p.username ? `@${p.username}` : ''} {p.school}</div></div></Link>
          {p.is_owner ? <span className="badge-pill founder">Founder</span> : (
            <div className="row wrap" style={{ gap: 14 }}>
              {([['teacher_verified', 'Blue check'], ['creator_verified', 'Green check'], ['go_plus', 'Go+']] as const).map(([k, label]) => (
                <label key={k} className="row" style={{ gap: 6, fontSize: '.85rem', fontWeight: 600, cursor: 'pointer' }}>
                  <span className="toggle"><input type="checkbox" checked={p[k]} onChange={e => set(p, { [k]: e.target.checked })} /><span /></span>{label}
                </label>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function Inbox() {
  const toast = useToast()
  const [items, setItems] = useState<{ id: string; subject: string; message: string; status: string; reply: string; created_at: string; who: Profile }[] | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const load = () => supabase.from('edu_support_tickets').select('*, who:edu_profiles(*)').order('created_at', { ascending: false }).limit(100).then(({ data }) => setItems((data ?? []) as never))
  useEffect(() => { load() }, [])
  async function reply(id: string, status: 'answered' | 'closed') {
    const { error } = await supabase.rpc('edu_reply_ticket', { tid: id, reply_text: drafts[id] ?? '', new_status: status })
    if (error) return toast(errMsg(error), 'error')
    toast('Sent'); load()
  }
  if (!items) return <div className="spinner" />
  if (!items.length) return <div className="empty"><Check /><div>No support messages.</div></div>
  return <div className="stack">{items.map(t => (
    <div key={t.id} className="card stack" style={{ gap: 8 }}>
      <div className="row between wrap"><b>{t.subject}</b><span className={`chip ${t.status === 'open' ? 'warn' : 'success'}`}>{t.status}</span></div>
      <div className="faint">{t.who.display_name}, {new Date(t.created_at).toLocaleString()}</div>
      <p style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{t.message}</p>
      <textarea className="input" rows={2} placeholder="Reply…" value={drafts[t.id] ?? t.reply} onChange={e => setDrafts({ ...drafts, [t.id]: e.target.value })} />
      <div className="row"><button className="btn primary sm" onClick={() => reply(t.id, 'answered')}>Send reply</button><button className="btn sm" onClick={() => reply(t.id, 'closed')}>Close</button></div>
    </div>
  ))}</div>
}

type SchoolRow = { id: string; name: string; city: string | null; country: string | null; verified: boolean; requested: string | null; created_at: string; members: number; admin: string | null }
function Schools() {
  const toast = useToast()
  const [rows, setRows] = useState<SchoolRow[] | null>(null)
  const load = () => supabase.rpc('edu_orgs_admin').then(({ data, error }) => { if (error) toast(errMsg(error), 'error'); setRows((data ?? []) as SchoolRow[]) })
  useEffect(() => { load() }, []) // eslint-disable-line react-hooks/exhaustive-deps
  async function set(o: SchoolRow, v: boolean) {
    try { await verifyOrg(o.id, v); toast(v ? `${o.name} is now a verified school` : 'Badge removed'); load() } catch (e) { toast(errMsg(e), 'error') }
  }
  if (!rows) return <div className="skeleton" style={{ height: 200 }} />
  if (!rows.length) return <div className="empty">No schools yet.</div>
  return (
    <div className="stack" style={{ gap: 10 }}>
      <p className="muted" style={{ margin: 0 }}>Check that a school is real (website, staff page, an email from the school) before giving the badge. Schools that asked are at the top.</p>
      {rows.map(o => (
        <div key={o.id} className="card row wrap" style={{ gap: 14, alignItems: 'center' }}>
          <Crest name={o.name} size={40} />
          <div style={{ flex: 1, minWidth: 200 }}>
            <div className="row wrap" style={{ gap: 8 }}><b>{o.name}</b>{o.verified && <VerifiedSchool small />}{!o.verified && o.requested && <span className="chip warn">Asked {new Date(o.requested).toLocaleDateString()}</span>}</div>
            <div className="faint">{[o.city, o.country].filter(Boolean).join(', ') || 'No place given'}, {o.members} member{o.members === 1 ? '' : 's'}, admin {o.admin ?? 'unknown'}</div>
          </div>
          <Link to={`/org?o=${o.id}`} className="btn sm ghost">Open</Link>
          <button className={`btn sm ${o.verified ? 'ghost' : 'primary'}`} onClick={() => set(o, !o.verified)}>{o.verified ? 'Remove badge' : 'Give Verified badge'}</button>
        </div>
      ))}
    </div>
  )
}
