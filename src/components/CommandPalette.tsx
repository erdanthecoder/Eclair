import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Home, Compass, Library, Settings, Plus, Sparkles, LifeBuoy, Timer, Palette, FileText, CalendarClock, Zap } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { setMode, MODES } from '../lib/modes'
import { useFocus } from '../lib/focus'

type Item = { id: string; label: string; hint?: string; icon: typeof Home; run: () => void; group: string }

export function CommandPalette() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)
  const [found, setFound] = useState<{ id: string; title: string; subject: string }[]>([])
  const nav = useNavigate()
  const focus = useFocus()
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setOpen(o => !o) }
      if (e.key === 'Escape') setOpen(false)
    }
    const onOpen = () => setOpen(true)
    window.addEventListener('keydown', onKey); window.addEventListener('revisedu-cmdk', onOpen)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('revisedu-cmdk', onOpen) }
  }, [])
  useEffect(() => { if (open) { setQ(''); setSel(0); setTimeout(() => inputRef.current?.focus(), 10) } }, [open])

  useEffect(() => {
    const term = q.trim().replace(/[%,()]/g, ' ')
    if (term.length < 2) { setFound([]); return }
    const t = setTimeout(() => {
      supabase.from('edu_resources').select('id, title, subject').or(`title.ilike.%${term}%,subject.ilike.%${term}%`).limit(6)
        .then(({ data }) => setFound(data ?? []))
    }, 160)
    return () => clearTimeout(t)
  }, [q])

  const go = (path: string) => () => nav(path)
  const items = useMemo<Item[]>(() => {
    const base: Item[] = [
      { id: 'home', label: 'Home', icon: Home, run: go('/'), group: 'Go to' },
      { id: 'disc', label: 'Discover', icon: Compass, run: go('/discover'), group: 'Go to' },
      { id: 'lib', label: 'My Resources', icon: Library, run: go('/library'), group: 'Go to' },
      { id: 'set', label: 'Settings', icon: Settings, run: go('/settings'), group: 'Go to' },
      { id: 'gp', label: 'Go+', icon: Zap, run: go('/goplus'), group: 'Go to' },
      { id: 'sup', label: 'RevisEdu Support', icon: LifeBuoy, run: go('/support'), group: 'Go to' },
      { id: 'new', label: 'Create a resource', icon: Plus, run: go('/create'), group: 'Do' },
      { id: 'mix', label: 'Start Revision Mix', icon: Sparkles, run: go('/revise'), group: 'Do' },
      { id: 'exam', label: 'Add an exam date', icon: CalendarClock, run: go('/?exam=new'), group: 'Do' },
      { id: 'focus', label: focus.on ? 'Stop Focus mode' : 'Start Focus mode (25 min)', icon: Timer, run: () => (focus.on ? focus.stop() : focus.start(25)), group: 'Do' },
      ...MODES.map(m => ({ id: `mode-${m.id}`, label: `${m.label} mode`, hint: m.hint, icon: Palette, run: () => setMode(m.id), group: 'Look' })),
    ]
    const t = q.trim().toLowerCase()
    const filtered = t ? base.filter(i => i.label.toLowerCase().includes(t)) : base
    return [...found.map(r => ({ id: r.id, label: r.title, hint: r.subject, icon: FileText, run: go(`/r/${r.id}`), group: 'Resources' })), ...filtered]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, found, focus.on])

  if (!open) return null
  const run = (i: Item) => { setOpen(false); i.run() }
  let lastGroup = ''
  return (
    <div className="cmdk-back" onMouseDown={() => setOpen(false)}>
      <div className="cmdk" onMouseDown={e => e.stopPropagation()} role="dialog" aria-label="Command palette">
        <div className="cmdk-input">
          <Search size={18} />
          <input ref={inputRef} value={q} placeholder="Search resources, jump anywhere, change mode…" onChange={e => { setQ(e.target.value); setSel(0) }}
            onKeyDown={e => {
              if (e.key === 'ArrowDown') { e.preventDefault(); setSel(s => Math.min(items.length - 1, s + 1)) }
              if (e.key === 'ArrowUp') { e.preventDefault(); setSel(s => Math.max(0, s - 1)) }
              if (e.key === 'Enter' && items[sel]) run(items[sel])
            }} />
          <span className="kbd">esc</span>
        </div>
        <div className="cmdk-list">
          {items.length === 0 && <div className="faint" style={{ padding: 16 }}>Nothing found.</div>}
          {items.map((i, k) => {
            const header = i.group !== lastGroup ? (lastGroup = i.group) : null
            return (
              <div key={i.group + i.id}>
                {header && <div className="cmdk-group eyebrow">{header}</div>}
                <button className={`cmdk-item ${k === sel ? 'sel' : ''}`} onMouseEnter={() => setSel(k)} onClick={() => run(i)}>
                  <i.icon />{i.label}{i.hint && <span className="ck-hint">{i.hint}</span>}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
