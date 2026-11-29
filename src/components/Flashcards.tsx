import { useEffect, useRef, useState } from 'react'
import { Layers, RotateCcw } from 'lucide-react'
import type { Flashcard } from '../lib/types'
import { schedule, type Grade, type Progress } from '../lib/srs'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { logStudy } from '../lib/studylog'
import { Markdown } from './Markdown'

function human(days: number) {
  if (days < 1 / 24) return `${Math.max(1, Math.round(days * 1440))}m`
  if (days < 1) return `${Math.round(days * 24)}h`
  if (days < 30) return `${Math.round(days)}d`
  return `${Math.round(days / 30)}mo`
}
const LABELS: [Grade, string, string][] = [[0, 'Again', 'danger'], [1, 'Hard', ''], [2, 'Good', ''], [3, 'Easy', 'primary']]

export function Flashcards({ cards, progress = {}, subject }: { cards: Flashcard[]; progress?: Record<string, Progress>; subject?: string | null }) {
  const { profile } = useAuth()
  const [queue, setQueue] = useState(cards)
  const [flipped, setFlipped] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const pending = useRef(0)
  const prog = useRef<Record<string, Progress>>({ ...progress })

  // log study in batches (and when leaving the page)
  useEffect(() => () => { if (profile && pending.current) logStudy(profile.id, 'cards', pending.current, subject) }, [profile, subject])

  const c = queue[0]
  async function grade(g: Grade) {
    if (!c) return
    const s = schedule(prog.current[c.id] ?? null, g)
    prog.current[c.id] = s
    setFlipped(false)
    setReviewed(n => n + 1)
    pending.current++
    setQueue(q => (g === 0 ? [...q.slice(1), c] : q.slice(1)))
    if (profile) {
      await supabase.from('edu_card_progress').upsert({ user_id: profile.id, card_id: c.id, ...s })
      if (pending.current >= 10) { logStudy(profile.id, 'cards', pending.current, subject); pending.current = 0 }
    }
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!c || (e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return
      if (e.key === ' ') { e.preventDefault(); setFlipped(f => !f) }
      if (flipped && /^[1-4]$/.test(e.key)) grade((+e.key - 1) as Grade)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (cards.length === 0) return <div className="empty"><Layers /><div>No flashcards here yet.</div></div>
  if (!c) return (
    <div className="card stack" style={{ textAlign: 'center', alignItems: 'center', padding: 32 }}>
      <h2>Deck complete <span className="hl">✦</span></h2>
      <p className="muted">{reviewed} reviews. Each card comes back just before you'd forget it.</p>
      <button className="btn primary" onClick={() => { setQueue(cards); setReviewed(0) }}><RotateCcw /> Study again</button>
    </div>
  )

  return (
    <div className="stack">
      <div className="row between"><span className="faint">{queue.length} left · {reviewed} reviewed</span><span className="faint"><span className="kbd">Space</span> flip · <span className="kbd">1</span>–<span className="kbd">4</span> grade</span></div>
      <div className="progress"><div style={{ width: `${(reviewed / (reviewed + queue.length)) * 100}%` }} /></div>
      <div className={`flip ${flipped ? 'on' : ''}`} onClick={() => setFlipped(f => !f)} tabIndex={0} key={c.id + reviewed} style={{ animation: 'reveal .4s var(--ease)' }}>
        <div className="flip-inner">
          <div className="flip-face"><Markdown>{c.front}</Markdown></div>
          <div className="flip-face back"><Markdown>{c.back}</Markdown></div>
        </div>
      </div>
      {flipped ? (
        <div className="grade-row">
          {LABELS.map(([g, label, cls], k) => (
            <button key={g} className={`btn ${cls}`} onClick={() => grade(g)}>
              {label}<small>{human(schedule(prog.current[c.id] ?? null, g).interval_days)} · {k + 1}</small>
            </button>
          ))}
        </div>
      ) : <button className="btn block" onClick={() => setFlipped(true)}>Show answer</button>}
    </div>
  )
}
