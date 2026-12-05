import Mascot from '../components/Mascot'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Check, ChevronRight, Plus, Trash2, Flame, Layers, PenLine, BookOpen, NotebookPen, Timer, AlertTriangle, Compass, Target, Lock,
  Trophy, Zap, Brain, Award, GraduationCap, PencilRuler, Medal, ScrollText } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { supabase, errMsg } from '../lib/supabase'
import { dueCount } from '../lib/api'
import { SUBJECTS } from '../lib/types'
import { useFocus } from '../lib/focus'
import { useGame } from '../lib/gamectx'
import { useToast } from '../components/Toast'
import { activity, computeMastery, daysUntil, openMistakes, type AttemptRow, type Exam, type LogRow } from '../lib/smart'
import { levelOf, titleOf, DAILY_GOAL, achievementState } from '../lib/game'
import { masteryOf, nextStep, type StepId } from '../lib/mastery'

type Log = Omit<LogRow, 'kind'> & { kind: LogRow['kind'] | 'note' | 'create'; resource_id: string | null }
type Res = { id: string; title: string; subject: string; body: string; q: { count: number }[]; c: { count: number }[] }
type Task = {
  id: string; title: string; sub: string; xp: number; icon: typeof Check
  done: boolean; progress?: [number, number]; href?: string; action?: () => void
}

const BADGE_ICON: Record<string, typeof Check> = {
  'first-quiz': Target, 'note-1': NotebookPen, 'streak-3': Flame, perfect: Medal, 'cards-100': Layers, 'focus-60': Timer,
  creator: PencilRuler, 'quiz-10': Zap, stuck: Brain, 'streak-7': Trophy, 'notes-10': ScrollText, 'level-5': GraduationCap,
}
const STEP_ICON: Record<StepId, typeof Check> = { learn: BookOpen, notes: NotebookPen, practise: PenLine, cards: Layers, mastered: Award }
const STEP_MODE: Record<StepId, string> = { learn: '', notes: '?mode=notes', practise: '?mode=quiz', cards: '?mode=cards', mastered: '' }
const STEP_KIND: Record<StepId, Log['kind']> = { learn: 'read', notes: 'note', practise: 'quiz', cards: 'cards', mastered: 'read' }
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString()
import { myAssignments, myOrgs, league, type Assignment, type MyOrg, type LeagueRow } from '../lib/orgs'
import { SchoolSeal } from '../components/OrgBadge'
import { School as SchoolIcon } from 'lucide-react'
const manualKey = () => `scientio-tasks-${new Date().toDateString()}`

export default function Home() {
  const { profile } = useAuth()
  const { stats, mastery: mrows } = useGame()
  const focus = useFocus()
  const nav = useNavigate()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const [attempts, setAttempts] = useState<AttemptRow[] | null>(null)
  const [exams, setExams] = useState<Exam[]>([])
  const [log, setLog] = useState<Log[]>([])
  const [due, setDue] = useState(0)
  const [allBadges, setAllBadges] = useState(false)
  const [res, setRes] = useState<Res[]>([])
  const [noted, setNoted] = useState<Set<string>>(new Set())
  const [ticked, setTicked] = useState<string[]>(() => { try { return JSON.parse(localStorage.getItem(manualKey()) || '[]') } catch { return [] } })
  const [showExam, setShowExam] = useState(sp.get('exam') === 'new')
  const [work, setWork] = useState<Assignment[]>([])
  const [school, setSchool] = useState<{ org: MyOrg; rows: LeagueRow[] } | null>(null)
  const [ex, setEx] = useState({ subject: profile?.subjects[0] ?? 'Mathematics', title: '', exam_date: '' })

  const loadExams = () => profile && supabase.from('edu_exams').select('*').eq('user_id', profile.id).gte('exam_date', new Date().toISOString().slice(0, 10)).order('exam_date').then(({ data }) => setExams((data ?? []) as Exam[]))

  useEffect(() => {
    if (!profile) return
    const uid = profile.id
    supabase.from('edu_attempts').select('score, total, created_at, missed, confident_wrong, resource:edu_resources(id, title, subject)')
      .eq('user_id', uid).order('created_at', { ascending: false }).limit(300)
      .then(({ data }) => setAttempts((data ?? []) as unknown as AttemptRow[]))
    loadExams()
    myAssignments().then(setWork).catch(() => {})
    myOrgs().then(async os => { const o = os[0]; if (o) setSchool({ org: o, rows: await league(o.id).catch(() => []) }) }).catch(() => {})
    dueCount(uid).then(setDue)
    supabase.from('edu_notes').select('resource_id').eq('user_id', uid).not('resource_id', 'is', null)
      .then(({ data }) => setNoted(new Set((data ?? []).map(n => n.resource_id as string))))
    const since = new Date(Date.now() - 130 * 86400000).toISOString()
    supabase.from('edu_study_log').select('kind, amount, created_at, subject, resource_id').eq('user_id', uid).gte('created_at', since)
      .order('created_at', { ascending: false }).limit(5000)
      .then(({ data }) => setLog((data ?? []) as Log[]))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile])

  // the topics you're in the middle of: anything you touched recently, newest first
  const recentIds = useMemo(() => {
    const ids: string[] = []
    for (const l of log) if (l.resource_id && !ids.includes(l.resource_id)) ids.push(l.resource_id)
    for (const id of Object.keys(mrows)) if (!ids.includes(id)) ids.push(id)
    return ids.slice(0, 12)
  }, [log, mrows])

  useEffect(() => {
    if (!recentIds.length) return
    supabase.from('edu_resources').select('id, title, subject, body, q:edu_questions(count), c:edu_flashcards(count)').in('id', recentIds)
      .then(({ data }) => setRes(((data ?? []) as unknown as Res[]).sort((a, b) => recentIds.indexOf(a.id) - recentIds.indexOf(b.id))))
  }, [recentIds])

  const topics = useMemo(() => res.map(r => {
    const m = mrows[r.id]
    const shape = { hasBody: !!r.body?.trim(), hasQuestions: (r.q[0]?.count ?? 0) > 0, hasCards: (r.c[0]?.count ?? 0) > 0 }
    return { r, mv: masteryOf(m, shape), next: nextStep(m, { ...shape, hasNote: noted.has(r.id) }) }
  }), [res, mrows, noted])

  const act = useMemo(() => activity(log as LogRow[]), [log])
  const today = useMemo(() => {
    const t = log.filter(l => isToday(l.created_at))
    const sum = (k: Log['kind']) => t.filter(l => l.kind === k).reduce((s, l) => s + l.amount, 0)
    return { rows: t, cards: sum('cards'), focus: sum('focus'), quiz: sum('quiz'), notes: sum('note') }
  }, [log])
  const subjects = useMemo(() => computeMastery(attempts ?? [], exams), [attempts, exams])
  const mistakes = useMemo(() => openMistakes(attempts ?? []), [attempts])

  const tasks = useMemo<Task[]>(() => {
    const list: Task[] = []
    for (const a of work.slice(0, 3)) {
      const since = new Date(a.created_at).getTime()
      const did = log.some(l => l.resource_id === a.resource_id && new Date(l.created_at).getTime() >= since)
      const due = a.due_at ? new Date(a.due_at) : null
      list.push({
        id: `a-${a.id}`, icon: SchoolIcon, title: `${a.title}`,
        sub: `Set by ${a.teacher ?? 'your teacher'} for ${a.class}${due ? `, due ${due.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}` : ''}.${a.note ? ` "${a.note}"` : ''}`,
        xp: 30, done: did, href: `/r/${a.resource_id}`,
      })
    }
    const mis = mistakes.misconceptions.length
    if (mis) list.push({ id: 'mis', icon: AlertTriangle, title: `Fix ${mis} answer${mis > 1 ? 's' : ''} you were sure about`, sub: 'You felt confident but got them wrong. These matter most.', xp: mis * 10, done: false, href: '/revise?tab=missed' })

    const cardGoal = Math.min(Math.max(due, today.cards ? 0 : 10), 30)
    if (due > 0 || today.cards > 0) {
      const goal = Math.max(cardGoal, Math.min(today.cards, 30)) || 10
      list.push({ id: 'cards', icon: Layers, title: `Review ${goal} flashcards`, sub: due ? `${due} are due. Catch them before you forget.` : 'Keep them fresh.', xp: goal * 3, done: today.cards >= goal, progress: [Math.min(today.cards, goal), goal], href: '/revise' })
    }

    for (const t of topics.filter(t => t.next.id !== 'mastered').slice(0, 2)) {
      const kind = STEP_KIND[t.next.id]
      const doneToday = today.rows.some(l => l.resource_id === t.r.id && l.kind === kind)
      list.push({
        id: `t-${t.r.id}`, icon: STEP_ICON[t.next.id], title: `${t.next.label}: ${t.r.title}`, sub: t.next.why,
        xp: t.next.id === 'learn' ? 15 : t.next.id === 'notes' ? 5 : t.next.id === 'practise' ? Math.max(30, (t.r.q[0]?.count ?? 3) * 10) : 30,
        done: doneToday, href: `/r/${t.r.id}${STEP_MODE[t.next.id]}`,
      })
    }

    const weak = subjects.find(s => s.strength < .7 && s.lastResource && !topics.slice(0, 2).some(t => t.r.id === s.lastResource!.id))
    if (weak) list.push({
      id: `s-${weak.subject}`, icon: Target, title: `Practise ${weak.subject}`,
      sub: weak.examInDays !== null ? `Exam in ${weak.examInDays} days and you're at ${Math.round(weak.strength * 100)}%.` : `It's at ${Math.round(weak.strength * 100)}% and fading.`,
      xp: 50, done: today.rows.some(l => l.kind === 'quiz' && l.subject === weak.subject), href: `/r/${weak.lastResource!.id}?mode=quiz`,
    })

    if (!topics.length && !list.length) list.push({ id: 'find', icon: Compass, title: 'Pick a topic to start', sub: 'Open anything in Discover. Your tasks build themselves from what you study.', xp: 15, done: today.rows.length > 0, href: '/discover' })
    list.push({ id: 'note', icon: NotebookPen, title: 'Write one note in your own words', sub: 'Even three lines. Writing it down is half of remembering it.', xp: 5, done: today.notes > 0, href: topics[0] ? `/r/${topics[0].r.id}?mode=notes` : '/library?tab=notes' })
    list.push({ id: 'focus', icon: Timer, title: 'Do 25 minutes of focus', sub: focus.on ? 'Running now. Keep going.' : 'Phone away. The timer counts it for you.', xp: 50, done: today.focus >= 25, progress: [Math.min(today.focus, 25), 25], action: () => (focus.on ? nav('/revise') : focus.start(25)) })
    return list.map(t => ({ ...t, done: t.done || ticked.includes(t.id) }))
  }, [work, log, mistakes, due, today, topics, subjects, ticked, focus, nav])

  function tick(id: string) {
    const next = ticked.includes(id) ? ticked.filter(x => x !== id) : [...ticked, id]
    setTicked(next)
    try { localStorage.setItem(manualKey(), JSON.stringify(next)) } catch { /* ignore */ }
  }
  function go(t: Task) { if (t.action) t.action(); else if (t.href) nav(t.href, { viewTransition: true }) }

  async function addExam(e: FormEvent) {
    e.preventDefault(); if (!profile) return
    const { error } = await supabase.from('edu_exams').insert({ ...ex, title: ex.title.trim() || `${ex.subject} exam`, user_id: profile.id })
    if (error) return toast(errMsg(error), 'error')
    setShowExam(false); setSp({}); setEx({ ...ex, title: '', exam_date: '' }); toast('Exam added. Your tasks will lean towards it.'); loadExams()
  }
  async function delExam(id: string) { await supabase.from('edu_exams').delete().eq('id', id); loadExams() }

  const lv = levelOf(stats.xp)
  const goalPct = Math.min(1, stats.today / DAILY_GOAL)
  const doneCount = tasks.filter(t => t.done).length
  const left = tasks.filter(t => !t.done).reduce((s, t) => s + t.xp, 0)
  const badges = achievementState(stats, act.streak)
  const earned = badges.filter(b => b.unlocked).length
  const nextTask = tasks.find(t => !t.done)
  const shownBadges = allBadges ? badges : [
    ...badges.filter(b => b.unlocked),
    ...badges.filter(b => !b.unlocked).sort((a, b) => b.current / b.goal - a.current / a.goal).slice(0, 3),
  ]
  const activeDays = act.cells.filter(c => c.level > 0).length
  const hour = new Date().getHours()
  const hello = hour < 5 ? 'Still up' : hour < 12 ? 'Morning' : hour < 18 ? 'Afternoon' : 'Evening'
  const first = profile?.display_name.split(' ')[0]

  const pct = tasks.length ? doneCount / tasks.length : 0
  const mascotLine = tasks.length === 0 ? 'Salam!' : doneCount === tasks.length ? 'All done! You were brilliant.' : doneCount === 0 ? `${tasks.length} quick wins today. Let's go!` : `${tasks.length - doneCount} to go. Keep it up!`

  return (
    <div className="hm">
      <section className="hm-hero">
        <svg className="hm-peaks" viewBox="0 0 800 160" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 160 L0 110 L90 60 L160 100 L260 30 L360 95 L430 70 L520 120 L610 50 L700 100 L800 70 L800 160 Z" fill="rgba(255,255,255,.08)" />
          <path d="M0 160 L0 130 L120 90 L220 125 L330 80 L450 130 L560 95 L680 135 L800 105 L800 160 Z" fill="rgba(255,255,255,.1)" />
        </svg>
        <div className="hm-hero-main">
          <div className="hm-date">{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="hm-hello">{hello}, {first}!</h1>
          <p className="hm-line">
            {doneCount === tasks.length && tasks.length > 0 ? "Today's list is done. Anything more is a bonus."
              : doneCount === 0 ? `${tasks.length} things to do today, worth ${left} XP.`
              : `${doneCount} done, ${tasks.length - doneCount} to go. ${left} XP left to win.`}
          </p>
          <div className="hm-cta">
            {nextTask
              ? <button className="hm-go" onClick={() => go(nextTask)}><span>{doneCount ? 'Keep going' : 'Start'}</span><b>{nextTask.title}</b><ChevronRight /></button>
              : <Link className="hm-go" to="/discover" viewTransition><span>Explore</span><b>Find something new to learn</b><ChevronRight /></Link>}
          </div>
          <div className="hm-stats">
            <div className={`hm-stat streak ${act.streak ? 'lit' : ''}`}><Flame /><div><b>{act.streak}</b><small>{act.streak === 1 ? 'day streak' : 'day streak'}</small></div></div>
            <div className="hm-stat goal">
              <svg viewBox="0 0 36 36" width="34" height="34"><circle cx="18" cy="18" r="15" className="r-bg" /><circle cx="18" cy="18" r="15" className="r-fg" strokeDasharray={`${goalPct * 94.2} 94.2`} /></svg>
              <div><b>{Math.min(stats.today, DAILY_GOAL)}/{DAILY_GOAL}</b><small>XP today</small></div>
            </div>
            <div className="hm-stat level">
              <span className="hm-lv">{lv.level}</span>
              <div className="hm-lvbar"><b>{titleOf(lv.level)}</b><span><i style={{ width: `${lv.progress * 100}%` }} /></span><small>{lv.toNext} XP to level {lv.level + 1}</small></div>
            </div>
          </div>
        </div>
        <Mascot size={230} className="hm-mascot" say={mascotLine} />
      </section>

      <div className="hm-grid">
        <section className="hm-card hm-today" aria-label="Today's tasks">
          <header className="hm-card-head">
            <div><h2>Today's path</h2><p>{doneCount} of {tasks.length} done</p></div>
            <div className="hm-today-bar" aria-hidden="true"><i style={{ width: `${pct * 100}%` }} /></div>
          </header>
          <ol className="hm-path">
            {tasks.map((t, i) => {
              const Icon = t.icon
              const tone = ['blue', 'orange', 'green', 'purple', 'pink', 'teal'][i % 6]
              return (
                <li key={t.id} className={`${t.done ? 'done' : ''} ${t === nextTask ? 'now' : ''}`}>
                  <button className={`hm-node ${tone}`} onClick={() => tick(t.id)} aria-label={t.done ? `Mark "${t.title}" as not done` : `Mark "${t.title}" as done`} aria-pressed={t.done}>
                    {t.done ? <Check /> : <Icon />}
                  </button>
                  <button className="hm-task" onClick={() => go(t)}>
                    <span className="hm-task-title">{t.title}</span>
                    <span className="hm-task-sub">{t.sub}</span>
                    {t.progress && !t.done && t.progress[0] > 0 && <span className="hm-task-prog"><i style={{ width: `${t.progress[0] / t.progress[1] * 100}%` }} /><em>{t.progress[0]} of {t.progress[1]}</em></span>}
                  </button>
                  <span className="hm-xp">+{t.xp} XP</span>
                </li>
              )
            })}
          </ol>
          <p className="hm-foot">Tasks tick themselves when you do them. Tap a circle to tick one by hand.</p>
        </section>

        <aside className="hm-side">
          <section className="hm-card">
            <header className="hm-card-head"><h2>Carry on</h2><Link to="/library" viewTransition className="hm-more">Library <ChevronRight /></Link></header>
            {topics.length === 0 ? (
              <p className="hm-empty">Topics you open show up here with how well you know them. <Link to="/discover" viewTransition>Find one in Discover</Link>.</p>
            ) : (
              <ul className="hm-carry">
                {topics.slice(0, 4).map(({ r, mv, next }) => (
                  <li key={r.id}>
                    <Link to={`/r/${r.id}${STEP_MODE[next.id]}`} viewTransition>
                      <svg viewBox="0 0 36 36" width="46" height="46" className={`hm-ring stage-${mv.stage.tone}`}><circle cx="18" cy="18" r="15" className="r-bg" /><circle cx="18" cy="18" r="15" className="r-fg" strokeDasharray={`${Math.max(mv.pct, 2) / 100 * 94.2} 94.2`} /><text x="18" y="22" textAnchor="middle">{mv.pct}</text></svg>
                      <span><b>{r.title}</b><small>{r.subject}, {next.id === 'mastered' ? 'mastered' : `next: ${next.label.toLowerCase()}`}</small></span>
                      <ChevronRight className="hm-chev" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {school && (
            <section className="hm-card hm-league">
              <header className="hm-card-head"><h2><Trophy /> League</h2><Link to={`/org?o=${school.org.id}`} viewTransition className="hm-more">{school.org.verified && <SchoolSeal size={14} />} {school.org.name} <ChevronRight /></Link></header>
              {school.rows.length === 0 ? <p className="hm-empty">No students in the league yet.</p> : (() => {
                const i = school.rows.findIndex(r => r.id === profile?.id)
                const start = i < 0 ? 0 : Math.max(0, i - 1)
                const near = school.rows.slice(start, start + 3)
                return (
                  <ol className="hm-league-list">
                    {near.map((r, k) => <li key={r.id} className={r.id === profile?.id ? 'me' : ''}><span className={`pos p${start + k + 1}`}>{start + k + 1}</span><b>{r.id === profile?.id ? 'You' : r.name}</b><em>{r.xp} XP</em></li>)}
                  </ol>
                )
              })()}
            </section>
          )}

          <section className="hm-card">
            <header className="hm-card-head"><h2>Exams</h2><button className="hm-more" onClick={() => setShowExam(s => !s)}><Plus /> Add</button></header>
            {showExam && (
              <form className="stack" style={{ gap: 8 }} onSubmit={addExam}>
                <select className="input" value={ex.subject} onChange={e => setEx({ ...ex, subject: e.target.value })}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select>
                <input className="input" type="date" required min={new Date().toISOString().slice(0, 10)} value={ex.exam_date} onChange={e => setEx({ ...ex, exam_date: e.target.value })} />
                <input className="input" maxLength={120} placeholder="Name, like Paper 1 (optional)" value={ex.title} onChange={e => setEx({ ...ex, title: e.target.value })} />
                <button className="btn primary" style={{ alignSelf: 'flex-start' }}>Save exam</button>
              </form>
            )}
            {exams.length === 0 && !showExam && <p className="hm-empty">Add an exam date and your tasks start leaning towards it.</p>}
            {exams.map(e => {
              const d = daysUntil(e.exam_date)
              return (
                <div key={e.id} className="hm-exam">
                  <span className={`hm-exam-d ${d <= 7 ? 'soon' : ''}`}><b>{d}</b><small>{d === 1 ? 'day' : 'days'}</small></span>
                  <span className="hm-exam-what"><b>{e.title}</b><small>{e.subject}, {new Date(e.exam_date + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</small></span>
                  <button className="btn ghost sm" onClick={() => delExam(e.id)} aria-label="Remove exam"><Trash2 /></button>
                </div>
              )
            })}
          </section>
        </aside>
      </div>

      <div className="hm-grid hm-grid-even">
        <section className="hm-card">
          <header className="hm-card-head"><h2>Subjects</h2><span className="hm-note">From your quiz results</span></header>
          {subjects.length === 0 ? <p className="hm-empty">Do a quiz and your subjects show up here, strongest first.</p> : (
            <div className="hm-subjects">
              {subjects.slice(0, 6).map(s => {
                const v = Math.round(s.strength * 100)
                return (
                  <Link key={s.subject} className="hm-subj" viewTransition to={s.lastResource ? `/r/${s.lastResource.id}?mode=quiz` : `/discover?subject=${encodeURIComponent(s.subject)}`}>
                    <span className="hm-subj-top"><b>{s.subject}</b><em>{v}%</em></span>
                    <span className="hm-subj-bar"><i className={v >= 75 ? 'good' : v >= 45 ? 'mid' : 'low'} style={{ width: `${Math.max(v, 3)}%` }} /></span>
                  </Link>
                )
              })}
            </div>
          )}
        </section>
        <section className="hm-card">
          <header className="hm-card-head"><h2>Last 18 weeks</h2><span className="hm-note">{act.weekMinutes} min this week</span></header>
          <div className="hm-heat" aria-label="Study activity over the last 18 weeks">
            {act.cells.map((c, i) => <i key={i} data-l={c.level} title={c.date.toDateString()} />)}
          </div>
          <p className="hm-note hm-heat-foot">{activeDays === 0 ? 'Nothing yet. One quiz lights up a square.' : `You studied on ${activeDays} ${activeDays === 1 ? 'day' : 'days'}.`}</p>
        </section>
      </div>

      <section className="hm-card">
        <header className="hm-card-head"><h2>Badges</h2><button className="hm-more" onClick={() => setAllBadges(v => !v)}>{allBadges ? 'Show fewer' : `${earned} of ${badges.length}, see all`}</button></header>
        <div className="hm-badges">
          {shownBadges.map((b, i) => {
            const Icon = BADGE_ICON[b.id] ?? Award
            return (
              <div key={b.id} className={`hm-badge ${b.unlocked ? `won t${i % 5}` : ''}`} title={b.desc}>
                <span className="hm-medal">{b.unlocked ? <Icon /> : <Lock />}</span>
                <b>{b.title}</b>
                <small>{b.unlocked ? b.desc : `${b.current} of ${b.goal}`}</small>
                {!b.unlocked && <span className="hm-badge-bar"><i style={{ width: `${Math.min(100, b.current / b.goal * 100)}%` }} /></span>}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
