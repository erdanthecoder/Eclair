import type { Profile } from '../lib/types'

function Check({ color, size = 16, title }: { color: string; size?: number; title: string }) {
  return (
    <span className="badge-i" title={title} aria-label={title}>
      <svg width={size} height={size} viewBox="0 0 24 24">
        <path fill={color} d="M12 1.5l2.6 1.9 3.2-.2 1 3 2.7 1.8-.8 3.1 1.3 3-2.4 2.1-.4 3.2-3.2.6L14.4 22 12 20.3 9.6 22l-1.6-2.8-3.2-.6-.4-3.2L2 13.3l1.3-3-.8-3.1 2.7-1.8 1-3 3.2.2L12 1.5z" />
        <path d="M7.8 12.3l2.8 2.8 5.6-5.8" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  )
}

export function FounderIcon({ size = 16 }: { size?: number }) {
  return (
    <span className="badge-i" title="Founder & Owner" aria-label="Founder and owner">
      <svg width={size} height={size} viewBox="0 0 24 24">
        <defs>
          <linearGradient id="fdr" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ff9a62" /><stop offset=".5" stopColor="#ff6a2c" /><stop offset="1" stopColor="#c4320a" />
          </linearGradient>
        </defs>
        <circle cx="12" cy="12" r="11" fill="url(#fdr)" />
        <path d="M6 15.5l1-6.2 3 2.6L12 7l2 4.9 3-2.6 1 6.2H6z" fill="#fff" />
        <rect x="6" y="16.4" width="12" height="1.8" rx=".9" fill="#fff" />
      </svg>
    </span>
  )
}

/** Inline icons next to a name */
export function NameBadges({ p, size = 16 }: { p: Pick<Profile, 'is_owner' | 'teacher_verified' | 'creator_verified'>; size?: number }) {
  return (
    <>
      {p.is_owner && <FounderIcon size={size} />}
      {p.teacher_verified && <Check color="var(--blue-check)" size={size} title="Teacher verified" />}
      {p.creator_verified && <Check color="var(--green-check)" size={size} title="Verified creator (Go+)" />}
    </>
  )
}

/** Larger labelled pills for profile pages */
export function BadgePills({ p }: { p: Profile }) {
  return (
    <div className="row wrap" style={{ gap: 6 }}>
      {p.is_owner && <span className="badge-pill founder"><FounderIcon size={16} /> Founder</span>}
      {p.teacher_verified && <span className="badge-pill teacher"><Check color="var(--blue-check)" title="Teacher verified" /> Teacher verified</span>}
      {p.creator_verified && <span className="badge-pill creator"><Check color="var(--green-check)" title="Verified creator" /> Verified creator</span>}
      {p.go_plus && <span className="badge-pill goplus">✦ Go+</span>}
    </div>
  )
}
