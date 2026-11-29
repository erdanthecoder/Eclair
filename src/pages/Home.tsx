import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Sparkles, Plus, Layers, BookMarked, Brain, AlertTriangle, Target, RotateCcw, Timer, Compass, Check, CalendarClock, Trash2, Flame, Trophy } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { supabase, errMsg } from '../lib/supabase'
import { fetchResources, dueCount, RES_SELECT } from '../lib/api'
import type { Resource } from '../lib/types'
import { SUBJECTS } from '../lib/types'
import { ResourceCard } from '../components/ResourceCard'
import { useFocus } from '../lib/focus'
import { useToast } from '../components/Toast'
import { CountUp } from '../components/CountUp'
import { activity, buildPlan, computeMastery, daysUntil, headline, openMistakes, type AttemptRow, type Exam, type LogRow, type PlanItem } from '../lib/smart'

const PLAN_ICON = { misconceptions: AlertTriangle, cards: Layers, practice: Target, missed: RotateCcw, focus: Timer, explore: Compass }
const todayKey = () => `revisedu-plan-${new Date().toDateString()}`

function Ring({ value, color, size = 92 }: { value: number; color: string; size?: number }) {
  const r = size / 2 - 7, C = 2 * Math.PI * r
  const [v, setV] = useState(0)
  useEffect(() => { const t = requestAnimationFrame(() => setV(value)); return () => cancelAnimationFrame(t) }, [value])
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--surface-2)" strokeWidth="9" fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth="9" fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - v)} />
      </svg>
      <div className="ring-val">{Math.round(value * 100)}%</div>
    </div>
  )
}

export default function Home() {
  const { profile } = useAuth()
  const focus = useFocus()
  const nav = useNavigate()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const [attempts, setAttempts] = useState<AttemptRow[] | null>(null)
  const [exams, setExams] = useState<Exam[]>([])
  const [log, setLog] = useState<LogRow[]>([])
  const [due, setDue] = useState(0)
  const [fresh, setFresh] = useState(0)
  const [mine, setMine] = useState<Resource[] | null>(null)
  const [saved, setSaved] = useState<Resource[]>([])
  const [done, setDone] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(todayKey()) || '[]') } catch { return [] } })
  const [showExam, setShowExam] = useState(sp.get('exam') === 'new')
  const [ex, setEx] = useState({ subject: profile?.subjects[0] ?? 'Mathematics', title: '', exam_date: '' })

  const loadExams = () => profile && supabase.from('edu_exams').select('*').eq('user_id', profile.id).gte('exam_date', new Date().toISOString().slice(0, 10)).order('exam_date').then(({ data }) => setExams((data ?? []) as Exam[]))

  useEffect(() => {
    if (!profile) return
    const uid = profile.id
    supabase.from('edu_attempts').select('score, total, created_at, missed, confident_wrong, resource:edu_resources(id, title, subject)')
      .eq('user_id', uid).order('created_at', { ascending: false }).limit(300)
      .then(({ data }) => setAttempts((data ?? []) as unknown as AttemptRow[]))
    loadExams()
    const since = new Date(Date.now() - 130 * 86400000).toISOString()
    supabase.from('edu_study_log').select('kind, amount, created_at, subject').eq('user_id', uid).gte('created_at', since).limit(5000)
      .then(({ data }) => setLog((data ?? []) as LogRow[]))
    dueCount(uid).then(setDue)
    ;(async () => {
      const { data: s } = await supabase.from('edu_saves').select('resource_id').eq('user_id', uid)
      const ids = (s ?? []).map(x => x.resource_id)
      if (!ids.length) return
      const { count: all } = await supabase.from('edu_flashcards').select('id', { count: 'exact', head: true }).in('resource_id', ids.slice(0, 100))
      const { count: seen } = await supabase.from('edu_card_progress').select('card_id', { count: 'exact', head: true }).eq('user_id', uid)
      setFresh(Math.max(0, (all ?? 0) - (seen ?? 0)))
    })()
    fetchResources(q => q.eq('author_id', uid).order('updated_at', { ascending: false }).limit(6)).then(setMine).catch(() => setMine([]))
    supabase.from('edu_saves').select(`resource:edu_resources(${RES_SELECT})`).eq('user_id', uid).order('created_at', { ascending: false }).limit(6)
      .then(({ data }) => setSaved(((data ?? []) as unknown as { resource: Resource | null }[]).map(x => x.resource).filter(Boolean) as Resource[]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile])

  const smart = useMemo(() => {
    const a = attempts ?? []
    const mastery = computeMastery(a, exams)
    const mistakes = openMistakes(a)
    const act = activity(log)
    const plan = buildPlan({ due, fresh, mistakes, mastery, todayPts: act.todayPts })
    const planMin = plan.filter(p => !done.includes(p.id)).reduce((m, p) => m + p.minutes, 0)
    return { mastery, mistakes, act, plan, planMin, line: headline(mastery, act.streak, planMin) }
  }, [attempts, exams, log, due, fresh, done])

  function toggle(id: string) {
    const next = done.includes(id) ? done.filter(x => x !== id) : [...done, id]
    setDone(next)
    try { localStorage.setItem(todayKey(), JSON.stringify(next)) } catch { /* ignore */ }
  }
  function open(p: PlanItem) {
    if (p.kind === 'focus') { focus.start(25); toggle(p.id); return }
    if (p.href) nav(p.href, { viewTransition: true })
  }
  async function addExam(e: FormEvent) {
    e.preventDefault(); if (!profile) return
    const { error } = await supabase.from('edu_exams').insert({ ...ex, title: ex.title.trim() || `${ex.subject} exam`, user_id: profile.id })
    if (error) return toast(errMsg(error), 'error')
    setShowExam(false); setSp({}); setEx({ ...ex, title: '', exam_date: '' }); toast('Exam added. Your plan now prioritises it.'); loadExams()
  }
  async function delExam(id: string) {
    await supabase.from('edu_exams').delete().eq('id', id); loadExams()
  }

  const hour = new Date().getHours()
  const greet = hour < 5 ? 'Up late' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const first = profile?.display_name.split(' ')[0]
  const doneCount = smart.plan.filter(p => done.includes(p.id)).length
  const strengthColor = (s: number) => (s >= .75 ? 'var(--success)' : s >= .45 ? 'var(--amber)' : 'var(--coral)')

  return (
    <>
      <section className="greet">
        <div className="stack" style={{ gap: 6, justifyContent: 'center' }}>
          <div className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="greet-title">{greet},<br /><span className="hl hl-draw">{first}</span> <em>let's revise.</em></h1>
          <p className="muted" style={{ fontSize: '1.08rem', maxWidth: 520 }}>{attempts === null ? 'Reading your progress…' : smart.line}</p>
          <div className="row wrap" style={{ marginTop: 6 }}>
            <Link to="/revise" viewTransition className="btn primary lg"><Sparkles /> Start Revision Mix</Link>
            <button className="btn lg" onClick={() => (focus.on ? focus.stop() : focus.start(25))}><Timer /> {focus.on ? 'Stop focus' : 'Focus 25'}</button>
          </div>
        </div>

        <div className="plan">
          <div className="plan-orb" />
          <div className="row between" style={{ position: 'relative' }}>
            <div><div className="eyebrow">Today's plan · made for you</div><h2 style={{ margin: '4px 0 0' }}>{smart.planMin > 0 ? `${smart.planMin} minutes` : 'All done ✦'}</h2></div>
            <div style={{ textAlign: 'right' }}><div style={{ font: '800 1.6rem var(--font-display)' }}>{doneCount}/{smart.plan.length}</div><div className="eyebrow">done</div></div>
          </div>
          <div className="stack" style={{ gap: 8, marginTop: 14, position: 'relative' }}>
            {smart.plan.map(p => {
              const Icon = PLAN_ICON[p.kind]
              const isDone = done.includes(p.id)
              return (
                <div key={p.id} className={`plan-item ${isDone ? 'done' : ''}`} role="button" tabIndex={0} onClick={() => open(p)} onKeyDown={e => e.key === 'Enter' && open(p)} style={{ cursor: 'pointer' }}>
                  <button className={`plan-check ${isDone ? 'on' : ''}`} aria-label={isDone ? 'Mark not done' : 'Mark done'} onClick={e => { e.stopPropagation(); toggle(p.id) }}>{isDone && <Check />}</button>
                  <div className="pi-icon"><Icon /></div>
                  <div style={{ minWidth: 0 }}><div className="pi-title">{p.title}</div><div className="pi-sub">{p.sub}</div></div>
                  <div className="pi-min">{p.minutes} min</div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <div className="stat-row" style={{ marginTop: 20 }}>
        <div className="stat-card reveal"><b><span className="streak-flame" style={{ fontSize: '1.4rem' }}>🔥</span> <CountUp value={smart.act.streak} /></b><span>Day streak</span></div>
        <div className="stat-card reveal"><b><CountUp value={due} /></b><span>Cards due now</span></div>
        <div className="stat-card reveal"><b><CountUp value={smart.mistakes.misconceptions.length} /></b><span>Misconceptions to fix</span></div>
        <div className="stat-card reveal"><b><CountUp value={smart.act.weekMinutes} /><small style={{ fontSize: '1rem' }}>m</small></b><span>Studied this week</span></div>
      </div>

      <div className="grid cols-2" style={{ marginTop: 20, alignItems: 'start' }}>
        <div className="card stack">
          <div className="row between"><h2 style={{ margin: 0 }}><Brain size={20} style={{ verticalAlign: -3 }} /> Memory map</h2><span className="faint">fades unless practised</span></div>
          {smart.mastery.length === 0 ? (
            <div className="faint">Take a quiz on any resource. Your memory of each subject appears here and fades realistically over time.</div>
          ) : (
            <div className="mastery">
              {smart.mastery.slice(0, 6).map(m => (
                <Link key={m.subject} to={m.lastResource ? `/r/${m.lastResource.id}?mode=quiz` : `/discover?subject=${encodeURIComponent(m.subject)}`} viewTransition className="ring-card card hover" style={{ color: 'var(--text)', padding: 14 }}>
                  <Ring value={m.strength} color={strengthColor(m.strength)} />
                  <b>{m.subject}</b>
                  <span className="faint">{m.sessions === 0 ? 'Not started' : m.retention < .5 ? 'Fading, revise soon' : `${Math.round(m.accuracy * 100)}% accuracy`}</span>
                  {m.examInDays !== null && <span className="chip warn"><CalendarClock /> {m.examInDays}d to exam</span>}
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="stack">
          <div className="card stack">
            <div className="row between"><h2 style={{ margin: 0 }}><CalendarClock size={20} style={{ verticalAlign: -3 }} /> Exams</h2>
              <button className="btn sm" onClick={() => setShowExam(s => !s)}><Plus /> Add</button></div>
            {showExam && (
              <form className="stack" style={{ gap: 8 }} onSubmit={addExam}>
                <div className="grid cols-2" style={{ gap: 8 }}>
                  <select className="input" value={ex.subject} onChange={e => setEx({ ...ex, subject: e.target.value })}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
                  <input className="input" type="date" required min={new Date().toISOString().slice(0, 10)} value={ex.exam_date} onChange={e => setEx({ ...ex, exam_date: e.target.value })} />
                </div>
                <input className="input" maxLength={120} placeholder="e.g. Paper 1, Mock, Final (optional)" value={ex.title} onChange={e => setEx({ ...ex, title: e.target.value })} />
                <button className="btn primary" style={{ alignSelf: 'flex-start' }}>Save exam</button>
              </form>
            )}
            {exams.length === 0 && !showExam && <div className="faint">Add your exam dates and your daily plan prioritises whatever is closest and weakest.</div>}
            {exams.map(e => {
              const d = daysUntil(e.exam_date)
              return (
                <div key={e.id} className="exam-row">
                  <div className="exam-days" style={{ color: d <= 7 ? 'var(--coral)' : 'var(--text)' }}>{d}<small>{d === 1 ? 'day' : 'days'}</small></div>
                  <div style={{ flex: 1, minWidth: 0 }}><b>{e.title}</b><div className="faint">{e.subject} · {new Date(e.exam_date + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</div></div>
                  <button className="btn ghost sm" onClick={() => delExam(e.id)} aria-label="Remove exam"><Trash2 /></button>
                </div>
              )
            })}
          </div>

          <div className="card stack">
            <div className="row between"><h2 style={{ margin: 0 }}><Flame size={20} style={{ verticalAlign: -3, color: 'var(--coral)' }} /> Activity</h2><span className="faint">{smart.act.streak} day streak</span></div>
            <div className="heat" aria-label="Study activity over the last 18 weeks">
              {smart.act.cells.map((c, i) => <i key={i} data-l={c.level} title={`${c.date.toDateString()}: ${Math.round(c.pts)} pts`} />)}
            </div>
            <div className="row faint" style={{ gap: 6, fontSize: '.75rem' }}>Less <span className="heat" style={{ gridTemplateRows: '13px' }}>{[0, 1, 2, 3, 4].map(l => <i key={l} data-l={l} />)}</span> More</div>
          </div>
        </div>
      </div>

      <div className="section-title"><h2><Layers size={20} /> Your resources</h2><Link to="/library" viewTransition className="btn sm">See all</Link></div>
      {mine === null ? <div className="grid cols-3">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 220 }} />)}</div>
        : mine.length === 0 ? <div className="empty"><Layers /><div>Make your own revision: notes, formulas, questions and flashcards.</div><Link to="/create" className="btn primary" style={{ marginTop: 12 }}><Plus /> Create your first</Link></div>
        : <div className="grid cols-3">{mine.map(r => <div key={r.id} className="reveal"><ResourceCard r={r} showStatus /></div>)}</div>}

      {saved.length > 0 && <>
        <div className="section-title"><h2><BookMarked size={20} /> Saved for later</h2></div>
        <div className="grid cols-3">{saved.map(r => <div key={r.id} className="reveal"><ResourceCard r={r} /></div>)}</div>
      </>}

      {attempts && attempts.length > 0 && <>
        <div className="section-title"><h2><Trophy size={20} /> Recent quizzes</h2></div>
        <div className="grid cols-3">
          {attempts.slice(0, 6).map((a, i) => {
            const pct = a.total ? Math.round(a.score / a.total * 100) : 0
            return (
              <Link key={i} to={a.resource ? `/r/${a.resource.id}?mode=quiz` : '#'} viewTransition className="card hover reveal" style={{ color: 'var(--text)' }}>
                <div className="row between"><span className="chip primary">{a.resource?.subject ?? '—'}</span><span className="faint">{new Date(a.created_at).toLocaleDateString()}</span></div>
                <h3 style={{ margin: '10px 0 8px' }}>{a.resource?.title ?? 'Deleted resource'}</h3>
                <div className="progress"><div style={{ width: `${pct}%` }} /></div>
                <div className="faint" style={{ marginTop: 6 }}>{a.score}/{a.total} correct · {pct}%{a.confident_wrong?.length ? ` · ${a.confident_wrong.length} misconception${a.confident_wrong.length > 1 ? 's' : ''}` : ''}</div>
              </Link>
            )
          })}
        </div>
      </>}
    </>
  )
}
