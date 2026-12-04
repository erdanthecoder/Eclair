import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from './auth'
import { useGame } from './gamectx'

type Phase = 'work' | 'break'
type Focus = { on: boolean; phase: Phase; endsAt: number; total: number; start: (min?: number) => void; stop: () => void; skip: () => void }
const Ctx = createContext<Focus>(null as unknown as Focus)
const KEY = 'revisedu-focus'

function chime() {
  try {
    const ac = new AudioContext()
    ;[660, 880, 990].forEach((f, i) => {
      const o = ac.createOscillator(); const g = ac.createGain()
      o.frequency.value = f; o.type = 'sine'
      g.gain.setValueAtTime(0, ac.currentTime + i * .18)
      g.gain.linearRampToValueAtTime(.12, ac.currentTime + i * .18 + .02)
      g.gain.exponentialRampToValueAtTime(.0001, ac.currentTime + i * .18 + .6)
      o.connect(g).connect(ac.destination); o.start(ac.currentTime + i * .18); o.stop(ac.currentTime + i * .18 + .7)
    })
  } catch { /* audio unavailable */ }
}

export function FocusProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const { track } = useGame()
  const [state, setState] = useState<{ on: boolean; phase: Phase; endsAt: number; total: number }>(() => {
    try { const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (s?.on && s.endsAt > Date.now()) return s } catch { /* ignore */ }
    return { on: false, phase: 'work', endsAt: 0, total: 0 }
  })
  const ref = useRef(state); ref.current = state

  useEffect(() => {
    document.documentElement.dataset.focus = state.on && state.phase === 'work' ? 'on' : 'off'
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  }, [state])

  const start = useCallback((min = 25) => setState({ on: true, phase: 'work', endsAt: Date.now() + min * 60000, total: min * 60000 }), [])
  const stop = useCallback(() => setState(s => ({ ...s, on: false })), [])
  const skip = useCallback(() => setState(s => s.phase === 'work'
    ? { on: true, phase: 'break', endsAt: Date.now() + 5 * 60000, total: 5 * 60000 }
    : { on: true, phase: 'work', endsAt: Date.now() + 25 * 60000, total: 25 * 60000 }), [])

  useEffect(() => {
    if (!state.on) return
    const t = setInterval(() => {
      const s = ref.current
      if (Date.now() < s.endsAt) return
      chime()
      if (s.phase === 'work' && profile) track('focus', Math.round(s.total / 60000), { label: 'Focus session done' })
      setState(s.phase === 'work'
        ? { on: true, phase: 'break', endsAt: Date.now() + 5 * 60000, total: 5 * 60000 }
        : { on: true, phase: 'work', endsAt: Date.now() + 25 * 60000, total: 25 * 60000 })
    }, 1000)
    return () => clearInterval(t)
  }, [state.on, profile, track])

  return <Ctx.Provider value={{ ...state, start, stop, skip }}>{children}</Ctx.Provider>
}
export const useFocus = () => useContext(Ctx)
