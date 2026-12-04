import { useEffect, useRef, useState } from 'react'
import type { SaveState } from '../components/NoteEditor'

/** Debounced autosave with retry. `save` is called with the latest value ~700ms after typing stops. */
export function useAutosave<T>(value: T, save: (v: T) => Promise<void>, enabled: boolean) {
  const [state, setState] = useState<SaveState>('idle')
  const first = useRef(true)
  const latest = useRef(value); latest.current = value
  const saver = useRef(save); saver.current = save
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (!enabled) return
    if (first.current) { first.current = false; return }      // don't save what we just loaded
    setState('saving')
    window.clearTimeout(timer.current)
    const run = async (attempt: number) => {
      try { await saver.current(latest.current); setState('saved') }
      catch { setState('error'); timer.current = window.setTimeout(() => run(attempt + 1), Math.min(15000, 3000 * attempt)) }
    }
    timer.current = window.setTimeout(() => run(1), 700)
    return () => window.clearTimeout(timer.current)
  }, [value, enabled])

  // save immediately if the tab is being closed mid-typing
  useEffect(() => {
    const flush = () => { if (state === 'saving') saver.current(latest.current).catch(() => {}) }
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [state])

  return state
}
