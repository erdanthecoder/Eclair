import { useState } from 'react'
import { Layers, RotateCcw } from 'lucide-react'
import type { Flashcard } from '../lib/types'
import { schedule, type Grade, type Progress } from '../lib/srs'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { Markdown } from './Markdown'

export function Flashcards({ cards, progress = {} }: { cards: Flashcard[]; progress?: Record<string, Progress> }) {
  const { profile } = useAuth()
  const [queue, setQueue] = useState(cards)
  const [flipped, setFlipped] = useState(false)
  const [reviewed, setReviewed] = useState(0)

  if (cards.length === 0) return <div className="empty"><Layers /><div>No flashcards here yet.</div></div>
  if (queue.length === 0) return (
    <div className="card stack" style={{ textAlign: 'center', alignItems: 'center', padding: 32 }}>
      <h2>Deck complete 🎉</h2><p className="muted">{reviewed} reviews. Cards come back exactly when you are about to forget them.</p>
      <button className="btn primary" onClick={() => { setQueue(cards); setReviewed(0) }}><RotateCcw /> Study again</button>
    </div>
  )

  const c = queue[0]
  async function grade(g: Grade) {
    const s = schedule(progress[c.id] ?? null, g)
    progress[c.id] = s
    setFlipped(false)
    setReviewed(n => n + 1)
    setQueue(q => (g === 0 ? [...q.slice(1), c] : q.slice(1)))
    if (profile) await supabase.from('edu_card_progress').upsert({ user_id: profile.id, card_id: c.id, ...s })
  }

  return (
    <div className="stack">
      <div className="row between"><span className="faint">{queue.length} left · {reviewed} reviewed</span><span className="faint">Tap card to flip · Space</span></div>
      <div className={`flip ${flipped ? 'on' : ''}`} onClick={() => setFlipped(f => !f)} tabIndex={0}
        onKeyDown={e => { if (e.key === ' ') { e.preventDefault(); setFlipped(f => !f) } }}>
        <div className="flip-inner">
          <div className="flip-face"><Markdown>{c.front}</Markdown></div>
          <div className="flip-face back"><Markdown>{c.back}</Markdown></div>
        </div>
      </div>
      {flipped ? (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
          <button className="btn danger" onClick={() => grade(0)}>Again</button>
          <button className="btn" onClick={() => grade(1)}>Hard</button>
          <button className="btn" onClick={() => grade(2)}>Good</button>
          <button className="btn primary" onClick={() => grade(3)}>Easy</button>
        </div>
      ) : <button className="btn block" onClick={() => setFlipped(true)}>Show answer</button>}
    </div>
  )
}
