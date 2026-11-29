import { BASE } from '../lib/base'
import { useEffect, useState } from 'react'

/** Short celebratory transition played right after signing in. */
export function WelcomeSplash({ name, onDone }: { name?: string; onDone: () => void }) {
  const [out, setOut] = useState(false)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const a = setTimeout(() => setOut(true), 1500)
    const b = setTimeout(onDone, 2050)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [onDone])
  return (
    <div className={`splash ${out ? 'out' : ''}`} role="status" aria-live="polite">
      <div className="aurora" aria-hidden><i /><i /><i /><i /></div>
      <div className="splash-inner">
        <svg className="splash-loop" viewBox="0 0 128 128" aria-hidden>
          <defs><linearGradient id="sl" x1="20" y1="110" x2="110" y2="40" gradientUnits="userSpaceOnUse"><stop stopColor="#ff4f6d" /><stop offset=".5" stopColor="#ff8a3d" /><stop offset="1" stopColor="#ffd36e" /></linearGradient></defs>
          <path d="M94.6 40.3 A40 40 0 1 1 50.3 28.4" stroke="url(#sl)" strokeWidth="8" strokeLinecap="round" fill="none" pathLength={1} />
        </svg>
        <img className="splash-logo" src={`${BASE}logo.png`} alt="" width={96} height={96} />
        <h1 className="splash-title">Welcome{name ? <>, <em>{name}</em></> : <> to <em>Scientio</em></>}</h1>
        <p className="splash-sub">Building today's plan…</p>
      </div>
    </div>
  )
}
