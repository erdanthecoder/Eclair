import { useEffect, useState, useRef } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Bookmark, BookmarkCheck, Pencil, Trash2, Download, FileText, Star, BookOpen, Layers, PenLine, Paperclip } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { RES_SELECT } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Flashcard, Question, Resource } from '../lib/types'
import { KIND_LABEL } from '../lib/types'
import { Markdown, tocOf } from '../components/Markdown'
import { logStudy } from '../lib/studylog'
import { Quiz, type QuizResult } from '../components/Quiz'
import { Flashcards } from '../components/Flashcards'
import { Avatar } from '../components/Avatar'
import { NameBadges } from '../components/Badges'
import { StatusChip } from '../components/ResourceCard'
import { SubjectCover } from '../components/Art'
import { CurriculumChip } from '../components/CurriculumPicker'
import { useToast } from '../components/Toast'

type Rating = { user_id: string; stars: number; comment: string; created_at: string; who: { display_name: string; avatar_url: string | null } | null }

export default function ResourceView() {
  const { id } = useParams()
  const [sp, setSp] = useSearchParams()
  const nav = useNavigate()
  const toast = useToast()
  const { profile } = useAuth()
  const [r, setR] = useState<Resource | null | undefined>(undefined)
  const [qs, setQs] = useState<Question[]>([])
  const [cards, setCards] = useState<Flashcard[]>([])
  const [saved, setSaved] = useState(false)
  const [ratings, setRatings] = useState<Rating[]>([])
  const [myStars, setMyStars] = useState(0)
  const [myComment, setMyComment] = useState('')
  const mode = sp.get('mode') ?? 'read'
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onScroll = () => {
      const h = document.documentElement
      const p = h.scrollHeight - h.clientHeight > 0 ? h.scrollTop / (h.scrollHeight - h.clientHeight) : 0
      if (barRef.current) barRef.current.style.transform = `scaleX(${p})`
    }
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll()
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!id || !profile) return
    supabase.from('edu_resources').select(RES_SELECT).eq('id', id).maybeSingle().then(({ data }) => setR(data as unknown as Resource | null))
    supabase.from('edu_questions').select('*').eq('resource_id', id).order('position').then(({ data }) => setQs((data ?? []) as Question[]))
    supabase.from('edu_flashcards').select('*').eq('resource_id', id).order('position').then(({ data }) => setCards((data ?? []) as Flashcard[]))
    supabase.from('edu_saves').select('resource_id').eq('user_id', profile.id).eq('resource_id', id).maybeSingle().then(({ data }) => setSaved(!!data))
    loadRatings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, profile])

  function loadRatings() {
    supabase.from('edu_ratings').select('user_id, stars, comment, created_at, who:edu_profiles(display_name, avatar_url)').eq('resource_id', id!)
      .order('created_at', { ascending: false }).limit(30).then(({ data }) => {
        const rows = (data ?? []) as unknown as Rating[]
        setRatings(rows)
        const mine = rows.find(x => x.user_id === profile?.id)
        if (mine) { setMyStars(mine.stars); setMyComment(mine.comment) }
      })
  }

  if (r === undefined) return <div className="center-screen"><div className="spinner" /></div>
  if (r === null) return <div className="empty"><FileText /><h2>Resource not found</h2><p>It may be private, in review, or deleted.</p><Link to="/discover" className="btn">Back to Discover</Link></div>

  const isAuthor = r.author_id === profile?.id
  const toc = tocOf(r.body)
  const minutes = Math.max(1, Math.round(r.body.split(/\s+/).length / 200))
  const setMode = (m: string) => setSp(m === 'read' ? {} : { mode: m })

  async function toggleSave() {
    if (!profile || !r) return
    if (saved) await supabase.from('edu_saves').delete().eq('user_id', profile.id).eq('resource_id', r.id)
    else await supabase.from('edu_saves').insert({ user_id: profile.id, resource_id: r.id })
    setSaved(!saved); toast(saved ? 'Removed from saved' : 'Saved to your Home')
  }
  async function onQuizDone(res: QuizResult) {
    if (!profile || !r) return
    await supabase.from('edu_attempts').insert({ user_id: profile.id, resource_id: r.id, score: res.score, total: res.total, missed: res.missed, confident_wrong: res.confidentWrong, mode: res.mode, seconds: res.seconds })
    logStudy(profile.id, 'quiz', res.total, r.subject)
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
    <div className="stack" style={{ gap: 18 }}>
      <div className="read-progress" ref={barRef} style={{ transform: 'scaleX(0)' }} />
      <SubjectCover subject={r.subject} image={r.cover_url} height={190} radius={22} />
      <div className="stack" style={{ gap: 10 }}>
        <div className="row wrap" style={{ gap: 6 }}>
          <span className="chip primary">{r.subject}</span><CurriculumChip value={r.curriculum} /><span className="chip">{KIND_LABEL[r.kind]}</span>
          {r.level && <span className="chip">{r.level}</span>}
          {isAuthor && <StatusChip r={r} />}
          {r.body && <span className="chip">{minutes} min read</span>}
          {r.rating_count > 0 && <span className="stars"><Star />{Number(r.rating_avg).toFixed(1)} <span className="faint">({r.rating_count})</span></span>}
        </div>
        <h1>{r.title}</h1>
        {r.summary && <p className="muted" style={{ fontSize: '1.05rem' }}>{r.summary}</p>}
        <div className="row wrap between">
          {r.author && (
            <Link to={`/u/${r.author.id}`} className="row" style={{ color: 'var(--text)', gap: 10 }}>
              <Avatar url={r.author.avatar_url} name={r.author.display_name} size={38} />
              <div><div className="row" style={{ gap: 4, fontWeight: 700 }}>{r.author.display_name}<NameBadges p={r.author} /></div>
                <div className="faint">Updated {new Date(r.updated_at).toLocaleDateString()}</div></div>
            </Link>
          )}
          <div className="row wrap">
            {!isAuthor && <button className="btn" onClick={toggleSave}>{saved ? <BookmarkCheck /> : <Bookmark />}{saved ? 'Saved' : 'Save'}</button>}
            {isAuthor && <Link to={`/edit/${r.id}`} className="btn"><Pencil /> Edit</Link>}
            {(isAuthor || profile?.is_owner) && <button className="btn danger" onClick={del}><Trash2 /></button>}
          </div>
        </div>
        {isAuthor && r.status === 'rejected' && r.review_note && <div className="card" style={{ borderLeft: '4px solid var(--danger)' }}><b>Reviewer note:</b> {r.review_note}</div>}
      </div>

      <div className="tabs" style={{ alignSelf: 'flex-start' }}>
        <button className={mode === 'read' ? 'on' : ''} onClick={() => setMode('read')}><BookOpen size={15} style={{ verticalAlign: -2 }} /> Learn</button>
        <button className={mode === 'quiz' ? 'on' : ''} onClick={() => setMode('quiz')}><PenLine size={15} style={{ verticalAlign: -2 }} /> Practice ({qs.length})</button>
        <button className={mode === 'cards' ? 'on' : ''} onClick={() => setMode('cards')}><Layers size={15} style={{ verticalAlign: -2 }} /> Flashcards ({cards.length})</button>
        {r.files.length > 0 && <button className={mode === 'files' ? 'on' : ''} onClick={() => setMode('files')}><Paperclip size={15} style={{ verticalAlign: -2 }} /> Files ({r.files.length})</button>}
      </div>

      <div style={{ maxWidth: mode === 'read' ? 1100 : 820 }}>
        {mode === 'read' && (r.body ? (
          <div className="reader">
            <div className="card" style={{ padding: 'clamp(18px, 3vw, 34px)' }}><Markdown>{r.body}</Markdown></div>
            {toc.length > 1 && <nav className="toc"><div className="eyebrow" style={{ marginBottom: 6 }}>On this page</div>{toc.map(t => <a key={t.id} href={`#${t.id}`} className={t.level === 3 ? 'l3' : ''}>{t.title}</a>)}</nav>}
          </div>
        ) : <div className="empty">No written explanation. Try Practice or Flashcards.</div>)}
        {mode === 'quiz' && <Quiz questions={qs} onDone={onQuizDone} />}
        {mode === 'cards' && <Flashcards cards={cards} subject={r.subject} />}
        {mode === 'files' && (
          <div className="stack" style={{ gap: 8 }}>
            {r.files.map(f => (
              <div key={f.path} className="file-row"><FileText /><div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</div><div className="faint">{(f.size / 1024 / 1024).toFixed(2)} MB</div></div>
                <button className="btn sm" onClick={() => download(f.path)}><Download /> Open</button></div>
            ))}
          </div>
        )}
      </div>

      {r.status === 'approved' && r.visibility === 'public' && (
        <div style={{ maxWidth: 820 }}>
          <div className="section-title"><h2>Reviews</h2></div>
          {!isAuthor && (
            <div className="card stack">
              <b>Assess this resource</b>
              <div className="row" style={{ gap: 4 }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} className="btn ghost sm" aria-label={`${n} stars`} onClick={() => setMyStars(n)} style={{ color: n <= myStars ? '#f5a524' : 'var(--text-3)' }}>
                    <Star style={{ fill: n <= myStars ? 'currentColor' : 'none' }} />
                  </button>
                ))}
              </div>
              <textarea className="input" rows={2} maxLength={1000} placeholder="What helped? What could be clearer?" value={myComment} onChange={e => setMyComment(e.target.value)} />
              <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={!myStars} onClick={rate}>Submit review</button>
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
        </div>
      )}
    </div>
  )
}
