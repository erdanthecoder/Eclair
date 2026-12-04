import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'
import { EMPTY_STATS, levelOf, titleOf, DAILY_GOAL, type GameStats } from './game'
import type { MasteryRow } from './mastery'
import { confetti } from './fx'

type Kind = 'quiz' | 'cards' | 'focus' | 'read' | 'note' | 'create'
type Pop = { id: number; xp: number; label: string }
type Ctx = {
  stats: GameStats; mastery: Record<string, MasteryRow>; ready: boolean
  refresh: () => Promise<void>
  /** Log a study action, award its XP and celebrate. Returns false if saving failed. */
  track: (kind: Kind, amount: number, opts?: { subject?: string | null; resourceId?: string | null; label?: string; xp?: number }) => Promise<boolean>
}
const GameCtx = createContext<Ctx>(null as unknown as Ctx)
const XP: Record<Kind, (n: number) => number> = { quiz: n => n * 10, cards: n => n * 3, focus: n => n * 2, read: () => 15, note: () => 5, create: () => 30 }

export function GameProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const [stats, setStats] = useState<GameStats>(EMPTY_STATS)
  const [mastery, setMastery] = useState<Record<string, MasteryRow>>({})
  const [ready, setReady] = useState(false)
  const [pops, setPops] = useState<Pop[]>([])
  const [levelUp, setLevelUp] = useState<number | null>(null)
  const prev = useRef<GameStats | null>(null)

  const refresh = useCallback(async () => {
    if (!profile) return
    const [g, m] = await Promise.all([supabase.rpc('edu_my_game'), supabase.rpc('edu_my_mastery')])
    if (!g.error && g.data) {
      const s = { ...EMPTY_STATS, ...(g.data as GameStats) }
      const before = prev.current
      if (before) {
        const a = levelOf(before.xp).level, b = levelOf(s.xp).level
        if (b > a) { setLevelUp(b); confetti({ count: 160 }) }
        else if (before.today < DAILY_GOAL && s.today >= DAILY_GOAL) confetti({ count: 100 })
      }
      prev.current = s
      setStats(s)
    }
    if (!m.error && m.data) setMastery(Object.fromEntries((m.data as MasteryRow[]).map(r => [r.resource_id, r])))
    setReady(true)
  }, [profile])

  useEffect(() => { refresh() }, [refresh])

  const track = useCallback<Ctx['track']>(async (kind, amount, opts = {}) => {
    if (!profile || amount <= 0) return false
    const { error } = await supabase.from('edu_study_log').insert({
      user_id: profile.id, kind, amount: Math.min(1000, Math.round(amount)), subject: opts.subject ?? null, resource_id: opts.resourceId ?? null,
    })
    if (error) return false
    const xp = opts.xp ?? XP[kind](amount)
    const id = Date.now() + Math.random()
    setPops(p => [...p, { id, xp, label: opts.label ?? '' }])
    setTimeout(() => setPops(p => p.filter(x => x.id !== id)), 2200)
    refresh()
    return true
  }, [profile, refresh])

  return (
    <GameCtx.Provider value={{ stats, mastery, ready, refresh, track }}>
      {children}
      <div className="xp-pops" aria-live="polite">
        {pops.map(p => <div key={p.id} className="xp-pop"><b>+{p.xp} XP</b>{p.label && <span>{p.label}</span>}</div>)}
      </div>
      {levelUp && (
        <div className="modal-back" onMouseDown={() => setLevelUp(null)}>
          <div className="modal levelup" onMouseDown={e => e.stopPropagation()} role="dialog" aria-label="Level up">
            <div className="lu-badge">{levelUp}</div>
            <div className="eyebrow">Level up</div>
            <h2 style={{ margin: 0 }}>You're now a <em>{titleOf(levelUp)}</em></h2>
            <p className="muted" style={{ margin: 0 }}>Every quiz, card and note counts. Keep going.</p>
            <button className="btn primary lg" onClick={() => setLevelUp(null)}>Keep learning</button>
          </div>
        </div>
      )}
    </GameCtx.Provider>
  )
}
export const useGame = () => useContext(GameCtx)
