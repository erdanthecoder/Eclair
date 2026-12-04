import { crest } from '../lib/orgs'

/** The rosette seal used on the Verified school badge. */
export function SchoolSeal({ size = 18 }: { size?: number }) {
  // 12-point scalloped rosette with a tick
  const pts: string[] = []
  for (let i = 0; i < 24; i++) {
    const a = (Math.PI * 2 * i) / 24 - Math.PI / 2
    const r = i % 2 ? 9.2 : 11
    pts.push(`${(12 + r * Math.cos(a)).toFixed(2)},${(12 + r * Math.sin(a)).toFixed(2)}`)
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden className="seal">
      <polygon points={pts.join(' ')} fill="#d9a53a" />
      <circle cx="12" cy="12" r="7.4" fill="#22336b" />
      <path d="M8.6 12.2l2.3 2.3 4.6-4.8" fill="none" stroke="#fff" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function VerifiedSchool({ small }: { small?: boolean }) {
  return (
    <span className={`vschool ${small ? 'sm' : ''}`} title="Scientio has checked that this is a real school">
      <SchoolSeal size={small ? 15 : 18} /><span>Verified school</span>
    </span>
  )
}

export function Crest({ name, accent, size = 56 }: { name: string; accent?: string; size?: number }) {
  return (
    <span className="crest" style={{ width: size, height: size * 1.12, background: accent || '#22336b', fontSize: size * 0.36 }} aria-hidden>
      <span>{crest(name)}</span>
    </span>
  )
}
