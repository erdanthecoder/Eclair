import { useEffect, useRef, useState } from 'react'
import { Palette, Check, Timer } from 'lucide-react'
import { getMode, setMode, MODES, type Mode } from '../lib/modes'
import { useFocus } from '../lib/focus'

export function ModeSwatches({ value, onPick }: { value: Mode; onPick: (m: Mode) => void }) {
  return (
    <div className="mode-swatches">
      {MODES.map(m => (
        <button key={m.id} className={`swatch ${value === m.id ? 'on' : ''}`} onClick={() => onPick(m.id)} title={m.hint}>
          <div className="sw-prev" style={{ background: m.id === 'auto' ? `linear-gradient(110deg, ${m.colors[0]} 50%, ${m.colors[1]} 50%)` : m.colors[0] }}>
            <i style={{ background: m.colors[1] }} /><i style={{ background: m.colors[2] }} /><i style={{ background: m.colors[3] }} />
          </div>
          <div className="sw-label">{m.label}{value === m.id && <Check />}</div>
        </button>
      ))}
    </div>
  )
}

export function ModePicker() {
  const [open, setOpen] = useState(false)
  const [mode, setM] = useState<Mode>(getMode)
  const focus = useFocus()
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onMode = (e: Event) => setM((e as CustomEvent<Mode>).detail)
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('revisedu-mode', onMode); document.addEventListener('mousedown', onDown); document.addEventListener('keydown', onKey)
    return () => { window.removeEventListener('revisedu-mode', onMode); document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [])

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button className={`icon-btn ${open ? 'on' : ''}`} onClick={() => setOpen(o => !o)} aria-label="Modes" title="Modes"><Palette /></button>
      {open && (
        <div className="popover stack" style={{ gap: 12 }}>
          <div className="eyebrow">Look</div>
          <ModeSwatches value={mode} onPick={m => { setM(m); setMode(m) }} />
          <div className="eyebrow">Study mode</div>
          <button className="btn block" onClick={() => { if (focus.on) focus.stop(); else focus.start(25); setOpen(false) }}>
            <Timer /> {focus.on ? 'Stop Focus mode' : 'Start Focus mode · 25 min'}
          </button>
          <div className="faint">Focus mode hides everything except what you're studying, then gives you a 5-minute break.</div>
        </div>
      )}
    </div>
  )
}
