import { useEffect, useState } from 'react'
import { Pause, SkipForward, Coffee, Brain } from 'lucide-react'
import { useFocus } from '../lib/focus'

export function FocusWidget() {
  const f = useFocus()
  const [now, setNow] = useState(Date.now())
  useEffect(() => { if (!f.on) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [f.on])
  if (!f.on) return null
  const left = Math.max(0, f.endsAt - now)
  const mm = String(Math.floor(left / 60000)).padStart(2, '0'); const ss = String(Math.floor(left / 1000) % 60).padStart(2, '0')
  const C = 2 * Math.PI * 22
  const pct = f.total ? left / f.total : 0
  const work = f.phase === 'work'
  return (
    <div className="focus-widget" role="timer" aria-label={`${work ? 'Focus' : 'Break'} ${mm}:${ss} left`}>
      <div className="focus-ring">
        <svg width="52" height="52"><circle cx="26" cy="26" r="22" stroke="var(--surface-2)" strokeWidth="5" fill="none" />
          <circle cx="26" cy="26" r="22" stroke={work ? 'var(--primary)' : 'var(--teal)'} strokeWidth="5" fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} /></svg>
        <span>{mm}:{ss}</span>
      </div>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div className="row" style={{ gap: 6, fontWeight: 700 }}>{work ? <Brain size={16} /> : <Coffee size={16} />}{work ? 'Focus mode' : 'Break time'}</div>
        <div className="faint">{work ? 'Distractions hidden. You got this.' : 'Stand up, drink water, look away.'}</div>
      </div>
      <button className="btn ghost sm" onClick={f.skip} title={work ? 'Take break now' : 'Back to focus'}><SkipForward /></button>
      <button className="btn ghost sm" onClick={f.stop} title="Stop"><Pause /></button>
    </div>
  )
}
