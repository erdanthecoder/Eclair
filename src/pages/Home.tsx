import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Sparkles, Compass, Plus, Trophy, Layers, BookMarked } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { fetchResources, dueCount, RES_SELECT } from '../lib/api'
import type { Resource } from '../lib/types'
import { ResourceCard } from '../components/ResourceCard'
import { HeroArt } from '../components/Art'

type Attempt = { id: string; score: number; total: number; created_at: string; resource: { id: string; title: string; subject: string } | null }

export default function Home() {
  const { profile } = useAuth()
  const [mine, setMine] = useState<Resource[] | null>(null)
  const [saved, setSaved] = useState<Resource[]>([])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [due, setDue] = useState(0)
  const [missedCount, setMissed] = useState(0)

  useEffect(() => {
    if (!profile) return
    const uid = profile.id
    fetchResources(q => q.eq('author_id', uid).order('updated_at', { ascending: false }).limit(6)).then(setMine).catch(() => setMine([]))
    supabase.from('edu_saves').select(`resource:edu_resources(${RES_SELECT})`).eq('user_id', uid).order('created_at', { ascending: false }).limit(6)
      .then(({ data }) => setSaved(((data ?? []) as unknown as { resource: Resource | null }[]).map(x => x.resource).filter(Boolean) as Resource[]))
    supabase.from('edu_attempts').select('id, score, total, created_at, missed, resource:edu_resources(id, title, subject)').eq('user_id', uid)
      .order('created_at', { ascending: false }).limit(8)
      .then(({ data }) => {
        const rows = (data ?? []) as unknown as (Attempt & { missed: string[] })[]
        setAttempts(rows)
        setMissed(rows.reduce((n, a) => n + (a.missed?.length ?? 0), 0))
      })
    dueCount(uid).then(setDue)
  }, [profile])

  const hour = new Date().getHours()
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + (a.total ? a.score / a.total : 0), 0) / attempts.length * 100) : null

  return (
    <>
      <section className="hero">
        <div className="hero-orb" />
        <HeroArt />
        <div style={{ position: 'relative' }}>
          <h1>{greet}, {profile?.display_name.split(' ')[0]} 👋</h1>
          <p>Your resources, your quizzes and a revision plan made from what you actually got wrong.</p>
          <div className="row wrap">
            <Link to="/revise" className="btn white lg"><Sparkles /> Start Revision Mix</Link>
            <Link to="/discover" className="btn lg"><Compass /> Discover</Link>
            <Link to="/create" className="btn lg"><Plus /> New resource</Link>
          </div>
          <div className="stats">
            <div className="stat"><b>{due}</b><span>Flashcards due</span></div>
            <div className="stat"><b>{missedCount}</b><span>Questions to retry</span></div>
            <div className="stat"><b>{attempts.length}</b><span>Recent quizzes</span></div>
            <div className="stat"><b>{avg === null ? '—' : `${avg}%`}</b><span>Average score</span></div>
          </div>
        </div>
      </section>

      <div className="section-title"><h2><Trophy size={20} style={{ verticalAlign: -3 }} /> Quizzes you had</h2></div>
      {attempts.length === 0 ? (
        <div className="empty"><Trophy /><div>No quizzes yet. Open any resource and press <b>Practice</b>.</div></div>
      ) : (
        <div className="grid cols-3">
          {attempts.map(a => {
            const pct = a.total ? Math.round(a.score / a.total * 100) : 0
            return (
              <Link key={a.id} to={a.resource ? `/r/${a.resource.id}?mode=quiz` : '#'} className="card hover" style={{ color: 'var(--text)' }}>
                <div className="row between"><span className="chip primary">{a.resource?.subject ?? '—'}</span><span className="faint">{new Date(a.created_at).toLocaleDateString()}</span></div>
                <h3 style={{ margin: '10px 0 8px' }}>{a.resource?.title ?? 'Deleted resource'}</h3>
                <div className="progress"><div style={{ width: `${pct}%` }} /></div>
                <div className="faint" style={{ marginTop: 6 }}>{a.score}/{a.total} correct · {pct}%</div>
              </Link>
            )
          })}
        </div>
      )}

      <div className="section-title"><h2><Layers size={20} style={{ verticalAlign: -3 }} /> Your resources</h2><Link to="/library" className="btn sm">See all</Link></div>
      {mine === null ? <div className="grid cols-3">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 160 }} />)}</div>
        : mine.length === 0 ? <div className="empty"><Layers /><div>Make your own revision — notes, formulas, questions and flashcards.</div><Link to="/create" className="btn primary" style={{ marginTop: 12 }}><Plus /> Create your first</Link></div>
        : <div className="grid cols-3">{mine.map(r => <ResourceCard key={r.id} r={r} showStatus />)}</div>}

      {saved.length > 0 && <>
        <div className="section-title"><h2><BookMarked size={20} style={{ verticalAlign: -3 }} /> Saved for later</h2></div>
        <div className="grid cols-3">{saved.map(r => <ResourceCard key={r.id} r={r} />)}</div>
      </>}
    </>
  )
}
