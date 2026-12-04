import { useCallback, useEffect, useRef, useState } from 'react'
import { QuickzyButton } from '../components/QuickzyButton'
import { AiGame } from '../components/AiGame'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Bookmark, BookmarkCheck, Pencil, Trash2, Download, FileText, Star, BookOpen, Layers, PenLine, Paperclip, NotebookPen, Check, ArrowRight, Highlighter, Wand2 } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { RES_SELECT } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useGame } from '../lib/gamectx'
import { masteryOf, nextStep, type StepId } from '../lib/mastery'
import { appendQuote, getResourceNote } from '../lib/notes'
import type { Flashcard, Question, Resource } from '../lib/types'
import { KIND_LABEL } from '../lib/types'
import { Markdown, tocOf } from '../components/Markdown'
import { Quiz, type QuizResult } from '../components/Quiz'
import { Flashcards } from '../components/Flashcards'
import { ResourceNotes } from '../components/ResourceNotes'
import { Avatar } from '../components/Avatar'
import { NameBadges } from '../components/Badges'
import { StatusChip } from '../components/ResourceCard'
import { SubjectCover } from '../components/Art'
import { CurriculumChip } from '../components/CurriculumPicker'
import { useToast } from '../components/Toast'

type Rating = { user_id: string; stars: number; comment: string; created_at: string; who: { display_name: string; avatar_url: string | null } | null }
type Mode = 'read' | 'notes' | 'quiz' | 'cards' | 'files'
const STEP_TO_MODE: Record<StepId, Mode> = { learn: 'read', notes: 'notes', practise: 'quiz', cards: 'cards', mastered: 'quiz' }

function MasteryRing({ pct, size = 76 }: { pct: number; size?: number }) {
  const r = size / 2 - 6, C = 2 * Math.PI * r
  const [v, setV] = useState(0)
  useEffect(() => { const t = requestAnimationFrame(() => setV(pct)); return () => cancelAnimationFrame(t) }, [pct])
  return (
    <div className="m-ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth="8" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--primary)" strokeWidth="8" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - v / 100)} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      <b>{pct}%</b>
    </div>
  )
}

export default function ResourceView() {
  const { id } = useParams()
  const [sp, setSp] = useSearchParams()
  const nav = useNavigate()
  const toast = useToast()
  const { profile } = useAuth()
  const { mastery, track } = useGame()
  const [r, setR] = useState<Resource | null | undefined>(undefined)
  const [qs, setQs] = useState<Question[]>([])
  const [aiGame, setAiGame] = useState(false)
  const [cards, setCards] = useState<Flashcard[]>([])
  const [saved, setSaved] = useState(false)
  const [hasNote, setHasNote] = useState(false)
  const [ratings, setRatings] = useState<Rating[]>([])
  const [myStars, setMyStars] = useState(0)
  const [myComment, setMyComment] = useState('')
  const [sel, setSel] = useState<{ text: string; x: number; y: number } | null>(null)
  const [notesKey, setNotesKey] = useState(0)
  const mode = (sp.get('mode') as Mode) ?? 'read'
  const barRef = useRef<HTMLDivElement>(null)
  const readerRef = useRef<HTMLDivElement>(null)
  const endRef = useRef<HTMLDivElement>(null)

  // reading progress bar
  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      const p = h.scrollHeight - h.clientHeight > 0 ? h.scrollTop / (h.scrollHeight - h.clientHeight) : 0
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const loadRatings = useCallback(() => {
    if (!id) return
    supabase.from('edu_ratings').select('user_id, stars, comment, created_at, who:edu_profiles(display_name, avatar_url)').eq('resource_id', id)
      .order('created_at', { ascending: false }).limit(30).then(({ data }) => {
        const rows = (data ?? []) as unknown as Rating[]
        setRatings(rows)
        const mine = rows.find(x => x.user_id === profile?.id)
        if (mine) { setMyStars(mine.stars); setMyComment(mine.comment) }
      })
  }, [id, profile?.id])

  useEffect(() => {
    if (!id || !profile) return
    setR(undefined)
    supabase.from('edu_resources').select(RES_SELECT).eq('id', id).maybeSingle().then(({ data, error }) => {
      if (error) toast(errMsg(error), 'error')
      setR((data as unknown as Resource) ?? null)
    })
    supabase.from('edu_questions').select('*').eq('resource_id', id).order('position').then(({ data }) => setQs((data ?? []) as Question[]))
    supabase.from('edu_flashcards').select('*').eq('resource_id', id).order('position').then(({ data }) => setCards((data ?? []) as Flashcard[]))
    supabase.from('edu_saves').select('resource_id').eq('user_id', profile.id).eq('resource_id', id).maybeSingle().then(({ data }) => setSaved(!!data))
    getResourceNote(profile.id, id).then(n => setHasNote(!!n?.body.trim())).catch(() => {})
    loadRatings()
  }, [id, profile, loadRatings, toast])

  // reading counts once the learner reaches the end of the explanation (once per day)
  useEffect(() => {
    if (mode !== 'read' || !r?.body || !endRef.current) return
    const key = `scientio-read-${r.id}-${new Date().toDateString()}`
    try { if (localStorage.getItem(key)) return } catch { /* storage blocked */ }
    const io = new IntersectionObserver(es => {
      if (!es.some(e => e.isIntersecting)) return
      io.disconnect()
      try { localStorage.setItem(key, '1') } catch { /* ignore */ }
      track('read', 1, { resourceId: r.id, subject: r.subject, label: 'Read to the end' })
    }, { threshold: 1 })
    io.observe(endRef.current)
    return () => io.disconnect()
  }, [mode, r, track])

  // highlight text while reading → "Add to my notes"
  useEffect(() => {
    if (mode !== 'read') { setSel(null); return }
    const place = () => {
      const s = window.getSelection()
      const text = s?.toString().trim() ?? ''
      if (!s || !s.rangeCount || !text || text.length < 3 || !readerRef.current?.contains(s.anchorNode)) { setSel(null); return }
      const rect = s.getRangeAt(0).getBoundingClientRect()
      // keep the button on screen even if the highlighted text has scrolled partly out of view
      const x = Math.min(window.innerWidth - 100, Math.max(100, rect.left + rect.width / 2))
      const y = Math.min(window.innerHeight - 80, Math.max(120, rect.top))
      setSel({ text, x, y })
    }
    const onUp = () => setTimeout(place, 10)
    document.addEventListener('mouseup', onUp); document.addEventListener('touchend', onUp)
    window.addEventListener('scroll', place, { passive: true })
    return () => { document.removeEventListener('mouseup', onUp); document.removeEventListener('touchend', onUp); window.removeEventListener('scroll', place) }
  }, [mode])

  if (r === undefined) return <div className="center-screen"><div className="spinner" /></div>
  if (r === null) return <div className="empty"><FileText /><h2>Resource not found</h2><p>It may be private, still in review, or deleted.</p><Link to="/discover" className="btn">Back to Discover</Link></div>

  const isAuthor = r.author_id === profile?.id
  const toc = tocOf(r.body)
  const minutes = Math.max(1, Math.round(r.body.split(/\s+/).length / 200))
  const setMode = (m: Mode) => { setSel(null); setSp(m === 'read' ? {} : { mode: m }) }
  const shape = { hasBody: !!r.body.trim(), hasQuestions: qs.length > 0, hasCards: cards.length > 0 }
  const m = mastery[r.id]
  const mv = masteryOf(m, shape)
  const next = nextStep(m, { ...shape, hasNote })
  const steps: { id: StepId; label: string; done: boolean; show: boolean }[] = [
    { id: 'learn', label: 'Learn', done: !!m?.has_read, show: shape.hasBody },
    { id: 'notes', label: 'Notes', done: hasNote, show: shape.hasBody },
    { id: 'practise', label: 'Practise', done: (m?.quiz ?? 0) >= 0.8, show: shape.hasQuestions },
    { id: 'cards', label: 'Flashcards', done: (m?.cards ?? 0) >= 0.8, show: shape.hasCards },
    { id: 'mastered', label: 'Mastered', done: mv.value >= 0.9, show: true },
  ]

  async function toggleSave() {
    if (!profile || !r) return
    const { error } = saved
      ? await supabase.from('edu_saves').delete().eq('user_id', profile.id).eq('resource_id', r.id)
      : await supabase.from('edu_saves').insert({ user_id: profile.id, resource_id: r.id })
    if (error) return toast(errMsg(error), 'error')
    setSaved(!saved); toast(saved ? 'Removed from your saved list' : 'Saved. You\'ll find it on Home.')
  }
  async function onQuizDone(res: QuizResult) {
    if (!profile || !r) return
    const { error } = await supabase.from('edu_attempts').insert({ user_id: profile.id, resource_id: r.id, score: res.score, total: res.total, missed: res.missed, confident_wrong: res.confidentWrong, mode: res.mode, seconds: res.seconds })
    if (error) return toast(`Your result couldn't be saved: ${errMsg(error)}`, 'error')
    track('quiz', res.total, { resourceId: r.id, subject: r.subject, label: `${res.score} of ${res.total} correct` })
  }
  async function addSelection() {
    if (!profile || !r || !sel) return
    try {
      const { created } = await appendQuote(profile.id, r.id, r.title, sel.text)
      if (created) track('note', 1, { resourceId: r.id, subject: r.subject, label: 'New note' })
      setHasNote(true); setNotesKey(k => k + 1)
      window.getSelection()?.removeAllRanges(); setSel(null)
      toast('Added to your notes')
    } catch (e) { toast(errMsg(e), 'error') }
  }
  async function download(path: string) {
    const { data, error } = await supabase.storage.from('edu-files').createSignedUrl(path, 120)
    if (error) return toast(errMsg(error), 'error')
    window.open(data.signedUrl, '_blank', 'noopener')
  }
  async function del() {
    if (!r || !confirm('Delete this resource permanently?')) return
    const { error } = await supabase.from('edu_resources').delete().eq('id', r.id)
    if (error) return toast(errMsg(error), 'error')
    toast('Deleted'); nav('/library')
  }
  async function rate() {
    if (!profile || !r || !myStars) return
    const { error } = await supabase.from('edu_ratings').upsert({ user_id: profile.id, resource_id: r.id, stars: myStars, comment: myComment.slice(0, 1000) })
    if (error) return toast(errMsg(error), 'error')
    toast('Thanks for your review'); loadRatings()
  }

  return (
    <div className="stack res-page" style={{ gap: 20 }}>
      <div className="read-progress" ref={barRef} style={{ transform: 'scaleX(0)' }} />
      {r.cover_url && <SubjectCover subject={r.subject} image={r.cover_url} height={180} radius={18} />}

      <header className="res-head">
        <div className="res-crumbs">
          <span className="chip primary">{r.subject}</span>
          <CurriculumChip value={r.curriculum} />
          <span className="chip">{KIND_LABEL[r.kind]}</span>
          {r.level && <span className="chip">{r.level}</span>}
          {isAuthor && <StatusChip r={r} />}
        </div>
        <h1 className="res-title">{r.title}</h1>
        {r.summary && <p className="res-sum">{r.summary}</p>}
        <div className="res-by">
          {r.author && (
            <Link to={`/u/${r.author.id}`} className="row" style={{ color: 'var(--text)', gap: 10 }}>
              <Avatar url={r.author.avatar_url} name={r.author.display_name} size={36} />
              <div>
                <div className="row" style={{ gap: 4, fontWeight: 650 }}>{r.author.display_name}<NameBadges p={r.author} /></div>
                <div className="faint">
                  Updated {new Date(r.updated_at).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                  {r.body && `, ${minutes} min read`}
                  {r.rating_count > 0 && <>, <Star size={12} className="inline-star" /> {Number(r.rating_avg).toFixed(1)}</>}
                </div>
              </div>
            </Link>
          )}
          <div className="row wrap" style={{ gap: 8 }}>
            {!isAuthor && <button className="btn sm" onClick={toggleSave}>{saved ? <BookmarkCheck /> : <Bookmark />}{saved ? 'Saved' : 'Save'}</button>}
            {isAuthor && <Link to={`/edit/${r.id}`} className="btn sm"><Pencil /> Edit</Link>}
            {(isAuthor || profile?.is_owner) && <button className="btn sm danger" onClick={del} aria-label="Delete"><Trash2 /></button>}
          </div>
        </div>
        {isAuthor && r.status === 'rejected' && r.review_note && <div className="note-box danger"><b>Reviewer note:</b> {r.review_note}</div>}
      </header>

      {/* smart resource: how well you know it and what to do next */}
      <section className="path-card">
        <MasteryRing pct={mv.pct} />
        <div className="path-main">
          <div className="path-top">
            <span className={`stage stage-${mv.stage.tone}`}>{mv.stage.label}</span>
            <span className="faint">How well you know this, from your reading, quiz results and flashcards</span>
          </div>
          <ol className="path-steps">
            {steps.filter(s => s.show).map(s => (
              <li key={s.id} className={`${s.done ? 'done' : ''} ${next.id === s.id ? 'next' : ''}`}>
                <button onClick={() => setMode(STEP_TO_MODE[s.id])}>
                  <span className="ps-dot">{s.done ? <Check size={13} /> : null}</span>{s.label}
                </button>
              </li>
            ))}
          </ol>
        </div>
        {next.id !== 'mastered' ? (
          <div className="path-next">
            <div><b>{next.label}</b><span className="faint">{next.why}</span></div>
            <button className="btn primary" onClick={() => setMode(STEP_TO_MODE[next.id])}>Go <ArrowRight /></button>
          </div>
        ) : <div className="path-next"><div><b>You've mastered this</b><span className="faint">{next.why}</span></div></div>}
      </section>

      <nav className="res-tabs" role="tablist">
        <button role="tab" aria-selected={mode === 'read'} className={mode === 'read' ? 'on' : ''} onClick={() => setMode('read')}><BookOpen /> Learn</button>
        <button role="tab" aria-selected={mode === 'notes'} className={mode === 'notes' ? 'on' : ''} onClick={() => setMode('notes')}><NotebookPen /> My notes{hasNote && <i className="tab-dot" />}</button>
        <button role="tab" aria-selected={mode === 'quiz'} className={mode === 'quiz' ? 'on' : ''} onClick={() => setMode('quiz')}><PenLine /> Practise <span className="tab-n">{qs.length}</span></button>
        <button role="tab" aria-selected={mode === 'cards'} className={mode === 'cards' ? 'on' : ''} onClick={() => setMode('cards')}><Layers /> Flashcards <span className="tab-n">{cards.length}</span></button>
        {r.files.length > 0 && <button role="tab" aria-selected={mode === 'files'} className={mode === 'files' ? 'on' : ''} onClick={() => setMode('files')}><Paperclip /> Files <span className="tab-n">{r.files.length}</span></button>}
        <span className="res-tabs-gap" />
        <QuickzyButton small title={r.title} subject={r.subject} id={r.id} questions={qs} cards={cards.map(c => ({ term: c.front, def: c.back }))} />
        {r.body?.trim() && <button className="btn sm qz-ai" onClick={() => setAiGame(true)}><Wand2 /> AI quiz game</button>}
      </nav>

      {aiGame && <AiGame title={r.title} subject={r.subject} id={r.id} body={r.body} onClose={() => setAiGame(false)} />}
      <div className="res-body" style={{ maxWidth: mode === 'read' ? 1100 : 860 }}>
        {mode === 'read' && (r.body ? (
          <div className="reader">
            <div className="card reading" ref={readerRef}>
              <Markdown>{r.body}</Markdown>
              <div ref={endRef} className="read-end"><Check size={16} /> You reached the end. Next: {next.id === 'learn' ? 'write your notes' : next.label.toLowerCase()}.</div>
            </div>
            {toc.length > 1 && <nav className="toc"><div className="eyebrow" style={{ marginBottom: 6 }}>On this page</div>{toc.map(t => <a key={t.id} href={`#${t.id}`} className={t.level === 3 ? 'l3' : ''}>{t.title}</a>)}</nav>}
          </div>
        ) : <div className="empty">There's no written explanation here. Try Practise or Flashcards.</div>)}
        {mode === 'notes' && <ResourceNotes key={notesKey} resource={r} onHasNote={setHasNote} />}
        {mode === 'quiz' && <Quiz questions={qs} onDone={onQuizDone} />}
        {mode === 'cards' && <Flashcards cards={cards} subject={r.subject} resourceId={r.id} />}
        {mode === 'files' && (
          <div className="stack" style={{ gap: 8 }}>
            {r.files.map(f => (
              <div key={f.path} className="file-row"><FileText /><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</div><div className="faint">{(f.size / 1024 / 1024).toFixed(2)} MB</div></div>
                <button className="btn sm" onClick={() => download(f.path)}><Download /> Open</button></div>
            ))}
          </div>
        )}
      </div>

      {sel && (
        <button className="sel-pop" style={{ left: sel.x, top: sel.y }} onMouseDown={e => e.preventDefault()} onClick={addSelection}>
          <Highlighter size={15} /> Add to my notes
        </button>
      )}

      {r.status === 'approved' && r.visibility === 'public' && (
        <section style={{ maxWidth: 860 }}>
          <h2 style={{ marginTop: 18 }}>Reviews</h2>
          {!isAuthor && (
            <div className="card stack">
              <b>How useful was this?</b>
              <div className="row" style={{ gap: 2 }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} className="btn ghost sm" aria-label={`${n} stars`} onClick={() => setMyStars(n)} style={{ color: n <= myStars ? '#e0a100' : 'var(--text-3)' }}>
                    <Star style={{ fill: n <= myStars ? 'currentColor' : 'none' }} />
                  </button>
                ))}
              </div>
              <textarea className="input" rows={2} maxLength={1000} placeholder="What helped? What could be clearer?" value={myComment} onChange={e => setMyComment(e.target.value)} />
              <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={!myStars} onClick={rate}>Post review</button>
            </div>
          )}
          <div className="stack" style={{ marginTop: 12, gap: 10 }}>
            {ratings.map(x => (
              <div key={x.user_id} className="card" style={{ padding: 14 }}>
                <div className="row between"><span className="row" style={{ gap: 8 }}><Avatar url={x.who?.avatar_url} name={x.who?.display_name} size={26} /><b>{x.who?.display_name}</b></span>
                  <span className="stars">{'★'.repeat(x.stars)}<span style={{ color: 'var(--border)' }}>{'★'.repeat(5 - x.stars)}</span></span></div>
                {x.comment && <p style={{ margin: '8px 0 0' }}>{x.comment}</p>}
              </div>
            ))}
            {ratings.length === 0 && <div className="faint">No reviews yet.</div>}
          </div>
        </section>
      )}
    </div>
  )
}
