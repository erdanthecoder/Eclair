import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useGame } from '../lib/gamectx'
import { Sparkles, Layers, PenLine } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import type { Flashcard, Question } from '../lib/types'
import type { Progress } from '../lib/srs'
import { Flashcards } from '../components/Flashcards'
import { Quiz, type QuizResult } from '../components/Quiz'

export default function Revise() {
  const { profile } = useAuth()
  const { track } = useGame()
  const [cards, setCards] = useState<Flashcard[] | null>(null)
  const [prog, setProg] = useState<Record<string, Progress>>({})
  const [missed, setMissed] = useState<Question[] | null>(null)
  const [sp] = useSearchParams()
  const [tab, setTab] = useState<'cards' | 'missed'>(sp.get('tab') === 'missed' ? 'missed' : 'cards')
  const [misSet, setMisSet] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (!profile) return
    const uid = profile.id
    ;(async () => {
      // 1) due cards
      const { data: due } = await supabase.from('edu_card_progress').select('*, card:edu_flashcards(*)').eq('user_id', uid)
        .lte('due_at', new Date().toISOString()).order('due_at').limit(60)
      const dueRows = (due ?? []) as unknown as (Progress & { card_id: string; card: Flashcard | null })[]
      const p: Record<string, Progress> = {}
      dueRows.forEach(r => { p[r.card_id] = { ease: r.ease, interval_days: r.interval_days, reps: r.reps } })
      // 2) fresh cards from saved + own resources the learner hasn't seen yet
      const { data: seen } = await supabase.from('edu_card_progress').select('card_id').eq('user_id', uid)
      const seenSet = new Set((seen ?? []).map(s => s.card_id))
      const { data: savedIds } = await supabase.from('edu_saves').select('resource_id').eq('user_id', uid)
      const { data: ownIds } = await supabase.from('edu_resources').select('id').eq('author_id', uid)
      const rids = [...(savedIds ?? []).map(s => s.resource_id), ...(ownIds ?? []).map(s => s.id)]
      let fresh: Flashcard[] = []
      if (rids.length) {
        const { data: f } = await supabase.from('edu_flashcards').select('*').in('resource_id', rids.slice(0, 100)).limit(200)
        fresh = ((f ?? []) as Flashcard[]).filter(c => !seenSet.has(c.id)).slice(0, 20)
      }
      setProg(p)
      setCards([...dueRows.map(r => r.card).filter(Boolean) as Flashcard[], ...fresh])

      // 3) missed questions: latest attempt per resource
      const { data: att } = await supabase.from('edu_attempts').select('resource_id, missed, confident_wrong, created_at').eq('user_id', uid).order('created_at', { ascending: false }).limit(150)
      const latest = new Map<string, { missed: string[]; cw: string[] }>()
      for (const a of att ?? []) if (!latest.has(a.resource_id)) latest.set(a.resource_id, { missed: a.missed ?? [], cw: a.confident_wrong ?? [] })
      const mis = new Set(Array.from(latest.values()).flatMap(v => v.cw))
      const ids = Array.from(new Set(Array.from(latest.values()).flatMap(v => [...v.cw, ...v.missed]))).slice(0, 50)
      setMisSet(mis)
      if (ids.length) {
        const { data: q } = await supabase.from('edu_questions').select('*').in('id', ids)
        // misconceptions first: they are the most valuable to fix
        setMissed(((q ?? []) as Question[]).sort((a, b) => Number(mis.has(b.id)) - Number(mis.has(a.id))))
      } else setMissed([])
    })()
  }, [profile])

  async function onMixDone(res: QuizResult) {
    if (!profile || !missed) return
    const byRes = new Map<string, Question[]>()
    missed.forEach(q => byRes.set(q.resource_id, [...(byRes.get(q.resource_id) ?? []), q]))
    const rows = Array.from(byRes.entries()).map(([rid, list]) => {
      const m = list.filter(q => res.missed.includes(q.id)).map(q => q.id)
      const cw = list.filter(q => res.confidentWrong.includes(q.id)).map(q => q.id)
      return { user_id: profile.id, resource_id: rid, score: list.filter(q => !res.wrong.includes(q.id)).length, total: list.length, missed: m, confident_wrong: cw, mode: 'mix', seconds: null }
    })
    if (rows.length) await supabase.from('edu_attempts').insert(rows)
    track('quiz', res.total, { label: 'Revision Mix' })
  }

  return (
    <div className="stack" style={{ maxWidth: 820, gap: 18 }}>
      <div>
        <div className="eyebrow">Built from your mistakes</div>
        <h1>Revision <em>Mix</em> <Sparkles size={26} style={{ verticalAlign: -2, color: 'var(--amber)' }} /></h1>
        <p className="muted">Built for you from flashcards that are due and every question you got wrong last time. Ten focused minutes beats an hour of rereading.</p>
      </div>
      <div className="tabs" style={{ alignSelf: 'flex-start' }}>
        <button className={tab === 'cards' ? 'on' : ''} onClick={() => setTab('cards')}><Layers size={14} style={{ verticalAlign: -2 }} /> Flashcards ({cards?.length ?? '…'})</button>
        <button className={tab === 'missed' ? 'on' : ''} onClick={() => setTab('missed')}><PenLine size={14} style={{ verticalAlign: -2 }} /> Retry missed ({missed?.length ?? '…'})</button>
      </div>
      {tab === 'cards' && (cards === null ? <div className="spinner" /> : cards.length === 0
        ? <div className="empty"><Layers /><div>Nothing due. Save resources with flashcards from <Link to="/discover">Discover</Link>, or make your own.</div></div>
        : <Flashcards cards={cards} progress={prog} />)}
      {tab === 'missed' && (missed === null ? <div className="spinner" /> : missed.length === 0
        ? <div className="empty"><PenLine /><div>No missed questions. Take a quiz on any resource to fill this up.</div></div>
        : <>
          {misSet.size > 0 && <div className="card row" style={{ borderLeft: '4px solid var(--coral)', padding: 14 }}><b>{misSet.size} misconception{misSet.size > 1 ? 's' : ''} first.</b><span className="muted">You were sure about these, so they're the most valuable to fix.</span></div>}
          <Quiz questions={missed} onDone={onMixDone} allowExam={false} />
        </>)}
    </div>
  )
}
