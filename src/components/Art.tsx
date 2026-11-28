import {
  Calculator, Atom, FlaskConical, Dna, BookText, Landmark, Globe2, Code2, TrendingUp, Briefcase,
  Languages, Palette, Music, Brain, GraduationCap, type LucideIcon,
} from 'lucide-react'

/* ---------- subject cover art ---------- */
const SUBJECT_ART: Record<string, { from: string; to: string; icon: LucideIcon }> = {
  Mathematics: { from: '#6d5bff', to: '#3b82f6', icon: Calculator },
  Physics: { from: '#0ea5e9', to: '#4f46e5', icon: Atom },
  Chemistry: { from: '#14b8a6', to: '#0e7490', icon: FlaskConical },
  Biology: { from: '#22c55e', to: '#0f766e', icon: Dna },
  English: { from: '#f43f5e', to: '#9333ea', icon: BookText },
  History: { from: '#d97706', to: '#9a3412', icon: Landmark },
  Geography: { from: '#10b981', to: '#2563eb', icon: Globe2 },
  'Computer Science': { from: '#334155', to: '#4f46e5', icon: Code2 },
  Economics: { from: '#059669', to: '#ca8a04', icon: TrendingUp },
  Business: { from: '#0f172a', to: '#475569', icon: Briefcase },
  Languages: { from: '#ec4899', to: '#f97316', icon: Languages },
  Art: { from: '#f97316', to: '#db2777', icon: Palette },
  Music: { from: '#8b5cf6', to: '#ec4899', icon: Music },
  Psychology: { from: '#a855f7', to: '#6366f1', icon: Brain },
  General: { from: '#6d5bff', to: '#0ea5a4', icon: GraduationCap },
}

export function SubjectCover({ subject, image, height = 120, radius = 0 }: { subject: string; image?: string | null; height?: number; radius?: number }) {
  const a = SUBJECT_ART[subject] ?? SUBJECT_ART.General
  if (image) {
    return <div className="cover" style={{ height, borderRadius: radius, backgroundImage: `url("${encodeURI(image)}")` }} role="img" aria-label={`${subject} cover`} />
  }
  const Icon = a.icon
  return (
    <div className="cover" style={{ height, borderRadius: radius, background: `linear-gradient(135deg, ${a.from}, ${a.to})` }} aria-hidden>
      <svg className="cover-pattern" width="100%" height="100%">
        <defs>
          <pattern id={`dots-${subject.replace(/\W/g, '')}`} width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.4" fill="rgba(255,255,255,.22)" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#dots-${subject.replace(/\W/g, '')})`} />
        <circle cx="88%" cy="-10%" r="90" fill="rgba(255,255,255,.12)" />
        <circle cx="8%" cy="120%" r="70" fill="rgba(255,255,255,.10)" />
      </svg>
      <Icon className="cover-icon" strokeWidth={1.4} />
    </div>
  )
}

/* ---------- auth page illustration ---------- */
export function StudyScene() {
  return (
    <svg className="scene" viewBox="0 0 520 380" fill="none" role="img" aria-label="Flashcards, a quiz and a verified teacher card floating above a stack of books">
      <defs>
        <linearGradient id="sc-card" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#fff" /><stop offset="1" stopColor="#eef0ff" /></linearGradient>
        <linearGradient id="sc-spark" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe29a" /><stop offset="1" stopColor="#ffb547" /></linearGradient>
        <filter id="sc-sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="12" stdDeviation="14" floodColor="#1e1b4b" floodOpacity=".35" /></filter>
      </defs>

      {/* books */}
      <g className="fl fl-3" filter="url(#sc-sh)">
        <rect x="150" y="300" width="230" height="30" rx="6" fill="#f59e0b" />
        <rect x="150" y="300" width="14" height="30" rx="3" fill="#b45309" />
        <rect x="166" y="270" width="200" height="30" rx="6" fill="#14b8a6" />
        <rect x="166" y="270" width="14" height="30" rx="3" fill="#0f766e" />
        <rect x="158" y="240" width="214" height="30" rx="6" fill="#f43f5e" />
        <rect x="158" y="240" width="14" height="30" rx="3" fill="#9f1239" />
        <rect x="190" y="281" width="120" height="5" rx="2.5" fill="rgba(255,255,255,.6)" />
        <rect x="186" y="251" width="140" height="5" rx="2.5" fill="rgba(255,255,255,.6)" />
      </g>

      {/* flashcard with formula */}
      <g className="fl fl-1" filter="url(#sc-sh)" transform="rotate(-8 120 120)">
        <rect x="30" y="60" width="190" height="120" rx="16" fill="url(#sc-card)" />
        <text x="125" y="112" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="30" fill="#312e81">E = mc²</text>
        <rect x="70" y="138" width="110" height="7" rx="3.5" fill="#c7d2fe" />
        <rect x="90" y="152" width="70" height="7" rx="3.5" fill="#e0e7ff" />
        <circle cx="200" cy="78" r="6" fill="#6d5bff" />
      </g>

      {/* quiz card */}
      <g className="fl fl-2" filter="url(#sc-sh)" transform="rotate(6 400 110)">
        <rect x="300" y="30" width="196" height="150" rx="16" fill="#fff" />
        <rect x="318" y="48" width="120" height="8" rx="4" fill="#312e81" />
        <rect x="318" y="62" width="80" height="8" rx="4" fill="#c7d2fe" />
        <rect x="318" y="84" width="160" height="22" rx="8" fill="#f1f5f9" />
        <rect x="318" y="112" width="160" height="22" rx="8" fill="#dcfce7" stroke="#22c55e" strokeWidth="2" />
        <rect x="318" y="140" width="160" height="22" rx="8" fill="#f1f5f9" />
        <circle cx="462" cy="123" r="8" fill="#22c55e" />
        <path d="M458 123l3 3 5-6" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="328" y="92" width="70" height="6" rx="3" fill="#cbd5e1" />
        <rect x="328" y="120" width="90" height="6" rx="3" fill="#86efac" />
        <rect x="328" y="148" width="60" height="6" rx="3" fill="#cbd5e1" />
      </g>

      {/* teacher verified card */}
      <g className="fl fl-3" filter="url(#sc-sh)">
        <rect x="320" y="200" width="180" height="64" rx="16" fill="#fff" />
        <circle cx="352" cy="232" r="18" fill="#a5b4fc" />
        <circle cx="352" cy="226" r="7" fill="#fff" />
        <path d="M339 244c3-7 8-10 13-10s10 3 13 10" fill="#fff" />
        <rect x="380" y="220" width="78" height="8" rx="4" fill="#312e81" />
        <rect x="380" y="236" width="56" height="7" rx="3.5" fill="#bae6fd" />
        <circle cx="474" cy="224" r="10" fill="#1d9bf0" />
        <path d="M469 224l3.5 3.5 6-6.5" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* lightbulb */}
      <g className="fl fl-2" transform="translate(40 220)">
        <circle cx="40" cy="40" r="38" fill="rgba(255,226,154,.25)" />
        <path d="M40 16a20 20 0 0 0-11 36.7V60h22v-7.3A20 20 0 0 0 40 16Z" fill="url(#sc-spark)" />
        <rect x="30" y="62" width="20" height="6" rx="3" fill="#fde68a" />
        <rect x="33" y="70" width="14" height="5" rx="2.5" fill="#fde68a" />
      </g>

      {/* sparkles */}
      <path className="tw" d="M260 20l4 11 11 4-11 4-4 11-4-11-11-4 11-4 4-11Z" fill="url(#sc-spark)" />
      <path className="tw tw-2" d="M470 300l3 7 7 3-7 3-3 7-3-7-7-3 7-3 3-7Z" fill="#fff" fillOpacity=".8" />
      <path className="tw tw-3" d="M20 30l2.5 6 6 2.5-6 2.5L20 47l-2.5-6-6-2.5 6-2.5L20 30Z" fill="#fff" fillOpacity=".7" />
    </svg>
  )
}

/* ---------- home hero illustration ---------- */
export function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 260 200" fill="none" aria-hidden>
      <defs>
        <linearGradient id="ha-s" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe29a" /><stop offset="1" stopColor="#ffb547" /></linearGradient>
      </defs>
      {/* open book */}
      <g className="fl fl-1">
        <path d="M30 120c30-14 60-12 96 6v62c-36-18-66-20-96-6v-62Z" fill="#fff" fillOpacity=".95" />
        <path d="M222 120c-30-14-60-12-96 6v62c36-18 66-20 96-6v-62Z" fill="#fff" fillOpacity=".78" />
        <rect x="48" y="140" width="56" height="6" rx="3" fill="#c7d2fe" />
        <rect x="48" y="154" width="44" height="6" rx="3" fill="#c7d2fe" />
        <rect x="146" y="140" width="56" height="6" rx="3" fill="#a5b4fc" />
        <rect x="146" y="154" width="40" height="6" rx="3" fill="#a5b4fc" />
      </g>
      {/* flashcards fanned */}
      <g className="fl fl-2">
        <rect x="70" y="24" width="84" height="58" rx="10" fill="#14b8a6" transform="rotate(-12 112 53)" />
        <rect x="96" y="20" width="84" height="58" rx="10" fill="#fff" transform="rotate(6 138 49)" />
        <text x="138" y="56" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontSize="17" fill="#312e81" transform="rotate(6 138 49)">a²+b²=c²</text>
      </g>
      {/* score ring */}
      <g className="fl fl-3">
        <circle cx="216" cy="56" r="26" fill="rgba(255,255,255,.14)" />
        <circle cx="216" cy="56" r="20" stroke="rgba(255,255,255,.25)" strokeWidth="6" />
        <circle cx="216" cy="56" r="20" stroke="url(#ha-s)" strokeWidth="6" strokeLinecap="round" strokeDasharray="100 126" transform="rotate(-90 216 56)" />
      </g>
      <path className="tw" d="M40 40l3 8 8 3-8 3-3 8-3-8-8-3 8-3 3-8Z" fill="url(#ha-s)" />
      <path className="tw tw-2" d="M236 140l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5 2.5-6Z" fill="#fff" fillOpacity=".8" />
    </svg>
  )
}
