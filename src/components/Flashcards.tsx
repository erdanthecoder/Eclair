import { useEffect, useMemo, useRef, useState } from 'react'
import { Layers, RotateCcw, Shuffle, Repeat2, Target, Hand } from 'lucide-react'
import type { Flashcard } from '../lib/types'
import { schedule, type Grade, type Progress } from '../lib/srs'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useGame } from '../lib/gamectx'
import { confetti, haptic, shuffle } from '../lib/fx'
import { Markdown } from './Markdown'

function human(days: number) {
  if (days < 1 / 24) return `${Math.max(1, Math.round(days * 1440))}m`
  if (days < 1) return `${Math.round(days * 24)}h`
  if (days < 30) return `${Math.round(days)}d`
  return `${Math.round(days / 30)}mo`
}
const LABELS: [Grade, string, string][] = [[0, 'Again', 'danger'], [1, 'Hard', ''], [2, 'Good', ''], [3, 'Easy', 'primary']]
const SWIPE_HINT = 'scientio-swipe-hint'

export function Flashcards({ cards, progress = {}, subject, resourceId }: { cards: Flashcard[]; progress?: Record<string, Progress>; subject?: string | null; resourceId?: string }) {
  const { profile } = useAuth()
  const { track } = useGame()
  const trackRef = useRef(track); trackRef.current = track
  const [reverse, setReverse] = useState(false)
  const [deck, setDeck] = useState<Flashcard[]>(cards)
  const [queue, setQueue] = useState<Flashcard[]>(cards)
  const [flipped, setFlipped] = useState(false)
  const [tally, setTally] = useState<Record<Grade, number>>({ 0: 0, 1: 0, 2: 0, 3: 0 })
  const [tricky, setTricky] = useState<string[]>([])
  const [exit, setExit] = useState<'' | 'left' | 'right' | 'up' | 'down'>('')
  const [drag, setDrag] = useState({ x: 0, y: 0, on: false })
  const [hint, setHint] = useState(() => { try { return !localStorage.getItem(SWIPE_HINT) } catch { return false } })
  const pending = useRef(0)
  const prog = useRef<Record<string, Progress>>({ ...progress })
  const start = useRef<{ x: number; y: number } | null>(null)

  // award XP in batches (and for any reviews left when the learner leaves)
  useEffect(() => () => { if (pending.current) trackRef.current('cards', pending.current, { subject, resourceId }) }, [subject, resourceId])

  const c = queue[0]
  const reviewed = tally[0] + tally[1] + tally[2] + tally[3]
  const total = reviewed + queue.length
  const face = (card: Flashcard, back: boolean) => (back !== reverse ? card.back : card.front)

  async function grade(g: Grade, dir?: typeof exit) {
    if (!c || exit) return
    const s = schedule(prog.current[c.id] ?? null, g)
    prog.current[c.id] = s
    if (g <= 1) setTricky(t => (t.includes(c.id) ? t : [...t, c.id]))
    g === 0 ? haptic.wrong() : haptic.right()
    setExit(dir ?? (g === 0 ? 'left' : g === 3 ? 'up' : g === 1 ? 'down' : 'right'))
    if (hint) { setHint(false); try { localStorage.setItem(SWIPE_HINT, '1') } catch { /* ignore */ } }
    setTimeout(() => {
      setTally(t => ({ ...t, [g]: t[g] + 1 }))
      setQueue(q => {
        const rest = q.slice(1)
        if (g === 0) return [...rest.slice(0, 3), c, ...rest.slice(3)]   // "Again" comes back after a few cards
        if (rest.length === 0) {
          setTimeout(() => confetti({ count: 90 }), 120)
          if (pending.current) { const n = pending.current; pending.current = 0; setTimeout(() => track('cards', n, { subject, resourceId, label: 'Deck complete' }), 400) }
        }
        return rest
      })
      setFlipped(false); setExit(''); setDrag({ x: 0, y: 0, on: false })
    }, 260)
    pending.current++
    if (profile) {
      await supabase.from('edu_card_progress').upsert({ user_id: profile.id, card_id: c.id, ...s })
      if (pending.current >= 10) { track('cards', pending.current, { subject, resourceId, label: `${pending.current} cards reviewed` }); pending.current = 0 }
    }
  }

  function restart(list: Flashcard[]) {
    setDeck(list); setQueue(list); setTally({ 0: 0, 1: 0, 2: 0, 3: 0 }); setTricky([]); setFlipped(false)
  }

  // swipe gestures (touch, pen or mouse): right Good, left Again, up Easy, down Hard
  function onDown(e: React.PointerEvent) { start.current = { x: e.clientX, y: e.clientY }; setDrag(d => ({ ...d, on: true })) }
  function onMove(e: React.PointerEvent) { if (start.current) setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, on: true }) }
  function onUp() {
    const { x, y } = drag
    start.current = null
    const far = Math.max(Math.abs(x), Math.abs(y)) > 90
    if (!far) { if (Math.abs(x) < 6 && Math.abs(y) < 6) { setFlipped(f => !f); haptic.tap() } setDrag({ x: 0, y: 0, on: false }); return }
    if (!flipped) { setFlipped(true); setDrag({ x: 0, y: 0, on: false }); return }   // first swipe just reveals
    if (Math.abs(x) > Math.abs(y)) grade(x > 0 ? 2 : 0, x > 0 ? 'right' : 'left')
    else grade(y < 0 ? 3 : 1, y < 0 ? 'up' : 'down')
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (!c || tag === 'INPUT' || tag === 'TEXTAREA') return
      if (e.key === ' ') { e.preventDefault(); setFlipped(f => !f) }
      if (flipped && /^[1-4]$/.test(e.key)) grade((+e.key - 1) as Grade)
      if (flipped && e.key === 'ArrowLeft') grade(0, 'left')
      if (flipped && e.key === 'ArrowRight') grade(2, 'right')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const swipeLabel = useMemo(() => {
    if (!drag.on || !flipped) return null
    const { x, y } = drag
    if (Math.max(Math.abs(x), Math.abs(y)) < 30) return null
    if (Math.abs(x) > Math.abs(y)) return x > 0 ? { t: 'Good', c: 'good' } : { t: 'Again', c: 'again' }
    return y < 0 ? { t: 'Easy', c: 'easy' } : { t: 'Hard', c: 'hard' }
  }, [drag, flipped])

  if (cards.length === 0) return <div className="empty"><Layers /><div>No flashcards here yet.</div></div>

  if (!c) {
    const known = Math.round(((tally[2] + tally[3]) / Math.max(1, reviewed)) * 100)
    const trickyCards = deck.filter(x => tricky.includes(x.id))
    return (
      <div className="card stack result-card" style={{ textAlign: 'center', alignItems: 'center', padding: 30 }}>
        <div className="eyebrow">Deck complete</div>
        <h2 style={{ margin: 0 }}>{known >= 80 ? 'Brilliant memory! 🎉' : known >= 50 ? 'Nice work, it\'s sticking.' : 'Good effort. Repetition is how it sticks.'}</h2>
        <div className="fc-summary">
          {LABELS.map(([g, label]) => <div key={g} className={`fs fs-${g}`}><b>{tally[g]}</b><span>{label}</span></div>)}
        </div>
        <p className="muted" style={{ margin: 0 }}>{reviewed} reviews done. Each card comes back right before you'd forget it.</p>
        <div className="row wrap" style={{ justifyContent: 'center' }}>
          {trickyCards.length > 0 && <button className="btn primary" onClick={() => restart(shuffle(trickyCards))}><Target /> Practise the {trickyCards.length} tricky one{trickyCards.length > 1 ? 's' : ''}</button>}
          <button className={`btn ${trickyCards.length ? '' : 'primary'}`} onClick={() => restart(cards)}><RotateCcw /> Study all again</button>
        </div>
      </div>
    )
  }

  const behind = queue.slice(1, 3)
  const style = exit ? undefined : drag.on ? { transform: `translate(${drag.x}px, ${drag.y}px) rotate(${drag.x / 18}deg)`, transition: 'none' } : undefined
  return (
    <div className="stack fc">
      <div className="row between wrap">
        <span className="faint">{queue.length} left, {reviewed} reviewed</span>
        <div className="row" style={{ gap: 6 }}>
          <button className="btn ghost sm" onClick={() => { setQueue(q => [q[0], ...shuffle(q.slice(1))]); haptic.tap() }} title="Shuffle the remaining cards"><Shuffle /> Shuffle</button>
          <button className={`btn ghost sm ${reverse ? 'on-toggle' : ''}`} onClick={() => { setReverse(r => !r); setFlipped(false) }} title="Show the answer side first"><Repeat2 /> {reverse ? 'Answer first' : 'Term first'}</button>
        </div>
      </div>
      <div className="progress"><div style={{ width: `${(reviewed / Math.max(1, total)) * 100}%` }} /></div>

      <div className="fc-stage">
        {behind.map((b, k) => <div key={b.id + k} className={`fc-behind b${k + 1}`} aria-hidden />)}
        <div
          className={`flip fc-top ${flipped ? 'on' : ''} ${exit ? 'exit-' + exit : ''}`} style={style} key={c.id + reviewed}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={() => { start.current = null; setDrag({ x: 0, y: 0, on: false }) }}
          tabIndex={0} role="button" aria-label={flipped ? 'Card back. Grade it below.' : 'Card front. Tap to flip.'}
        >
          <div className="flip-inner">
            <div className="flip-face"><Markdown>{face(c, false)}</Markdown></div>
            <div className="flip-face back"><Markdown>{face(c, true)}</Markdown></div>
          </div>
          {swipeLabel && <div className={`swipe-tag ${swipeLabel.c}`}>{swipeLabel.t}</div>}
        </div>
      </div>

      {hint && <div className="faint swipe-hint"><Hand size={15} /> Tap to flip. Then swipe: <b>right</b> for Good, <b>left</b> for Again, <b>up</b> for Easy, <b>down</b> for Hard</div>}

      {flipped ? (
        <div className="grade-row">
          {LABELS.map(([g, label, cls], k) => (
            <button key={g} className={`btn ${cls}`} onClick={() => grade(g)}>
              {label}<small>{human(schedule(prog.current[c.id] ?? null, g).interval_days)}</small>
            </button>
          ))}
        </div>
      ) : <button className="btn block" onClick={() => setFlipped(true)}>Show answer <span className="kbd">Space</span></button>}
    </div>
  )
}
