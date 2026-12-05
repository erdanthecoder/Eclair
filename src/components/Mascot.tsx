import { useEffect, useId, useRef, useState } from 'react'

// Bars, the Tədqiqat snow leopard. Eyes follow the pointer, blinks, wags his tail, and reacts when you tap him.
const LINES = [
  'Salam!', 'Quiz time?', 'You can do this.', 'One page at a time.', 'Research mode: on.', 'Purr. Nice work.',
  'Test yourself, then check.', 'Five minutes counts.', 'That tickles!', 'Snow leopards never skip revision.',
]

type Props = { size?: number; bg?: boolean; say?: string; className?: string }

export default function Mascot({ size = 220, bg = false, say, className = '' }: Props) {
  const ref = useRef<SVGSVGElement>(null)
  const uid = 'm' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const [look, setLook] = useState({ x: 0, y: 0 })
  const [blink, setBlink] = useState(false)
  const [happy, setHappy] = useState(0)
  const [line, setLine] = useState<string | null>(say ?? null)

  useEffect(() => { setLine(say ?? null) }, [say])

  useEffect(() => {
    function move(e: PointerEvent) {
      const r = ref.current?.getBoundingClientRect(); if (!r) return
      const cx = r.left + r.width / 2, cy = r.top + r.height * 0.4
      const dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1
      const k = Math.min(1, d / 300)
      setLook({ x: (dx / d) * 7 * k, y: (dy / d) * 6 * k })
    }
    window.addEventListener('pointermove', move)
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useEffect(() => {
    let t: number
    const loop = () => {
      t = window.setTimeout(() => { setBlink(true); window.setTimeout(() => setBlink(false), 140); loop() }, 2600 + Math.random() * 3200)
    }
    loop()
    return () => clearTimeout(t)
  }, [])

  function pet() {
    setHappy(h => h + 1)
    setLine(LINES[Math.floor(Math.random() * LINES.length)])
    setBlink(true); window.setTimeout(() => setBlink(false), 260)
  }
  useEffect(() => {
    if (!happy) return
    const t = window.setTimeout(() => setLine(say ?? null), 2600)
    return () => clearTimeout(t)
  }, [happy, say])

  const eye = { transform: `translate(${look.x}px, ${look.y}px)`, transition: 'transform .12s ease-out' }
  const lid = { transform: blink ? 'scaleY(.08)' : 'scaleY(1)' }

  return (
    <div className={`mascot ${className}`} style={{ width: size }}>
      {line && <div className="mascot-say" key={line + happy} role="status">{line}</div>}
      <button type="button" className={`mascot-btn ${happy ? 'joy' : ''}`} key={happy} onClick={pet} aria-label="Pet Bars the snow leopard">
        <svg ref={ref} viewBox="0 0 512 512" width={size} height={size} aria-hidden="true">
          <defs>
            <path id={`${uid}h`} d="M256 78 C 352 78 418 134 424 214 C 446 232 452 262 440 286 C 452 292 446 314 428 316 C 404 356 340 382 256 382 C 172 382 108 356 84 316 C 66 314 60 292 72 286 C 60 262 66 232 88 214 C 94 134 160 78 256 78 Z" />
            <clipPath id={`${uid}c`}><use href={`#${uid}h`} /></clipPath>
          </defs>
          {bg && <><rect width="512" height="512" fill="#3D7BFF" /><circle cx="256" cy="246" r="232" fill="#4C89FF" /></>}

          <g className="m-tail">
            <path d="M430 500 C 520 430 500 330 452 300 C 420 280 400 300 408 322" stroke="#E6EBF3" strokeWidth="44" strokeLinecap="round" fill="none" />
            <path d="M430 500 C 520 430 500 330 452 300 C 420 280 400 300 408 322" stroke="#3A4258" strokeWidth="44" fill="none" strokeDasharray="12 30" strokeDashoffset="-20" />
            <circle cx="408" cy="322" r="22" fill="#3A4258" />
          </g>

          <g className="m-body">
            <g className="m-ear m-ear-l">
              <circle cx="146" cy="110" r="44" fill="#3A4258" /><circle cx="150" cy="116" r="36" fill="#EEF2F8" /><circle cx="152" cy="120" r="20" fill="#F8C3CF" />
            </g>
            <g className="m-ear m-ear-r">
              <circle cx="366" cy="110" r="44" fill="#3A4258" /><circle cx="362" cy="116" r="36" fill="#EEF2F8" /><circle cx="360" cy="120" r="20" fill="#F8C3CF" />
            </g>

            <use href={`#${uid}h`} fill="#F6F8FC" />
            <g clipPath={`url(#${uid}c)`}>
              <ellipse cx="256" cy="430" rx="250" ry="110" fill="#E2E8F2" />
              <g fill="#3A4258">
                <circle cx="256" cy="112" r="9" /><circle cx="232" cy="128" r="7" /><circle cx="280" cy="128" r="7" />
                <circle cx="214" cy="104" r="6" /><circle cx="298" cy="104" r="6" /><circle cx="256" cy="140" r="5.5" />
                <circle cx="112" cy="214" r="6" /><circle cx="128" cy="204" r="5" /><circle cx="126" cy="226" r="5" />
                <circle cx="400" cy="214" r="6" /><circle cx="384" cy="204" r="5" /><circle cx="386" cy="226" r="5" />
                <circle cx="104" cy="248" r="5" /><circle cx="408" cy="248" r="5" />
                <circle cx="186" cy="96" r="6" /><circle cx="326" cy="96" r="6" />
                <circle cx="94" cy="280" r="5" /><circle cx="418" cy="280" r="5" />
              </g>
            </g>

            <ellipse className="m-blush" cx="152" cy="276" rx="24" ry="14" fill="#FF9DB4" />
            <ellipse className="m-blush" cx="360" cy="276" rx="24" ry="14" fill="#FF9DB4" />

            {[194, 318].map((cx, i) => (
              <g key={cx} className="m-eye" style={{ ...lid, transformOrigin: `${cx}px 208px` }}>
                <ellipse cx={cx} cy="208" rx="40" ry="42" fill="#2A3245" />
                <ellipse cx={cx + (i ? -2 : 2)} cy="210" rx="32" ry="34" fill="#7FD3B5" />
                <g style={eye}>
                  <ellipse cx={cx + (i ? -2 : 2)} cy="224" rx="30" ry="18" fill="#5EC09E" opacity=".55" />
                  <ellipse cx={cx + (i ? -4 : 4)} cy="212" rx="15" ry="22" fill="#141A2C" />
                  <circle cx={cx + (i ? 6 : 14)} cy="194" r="11" fill="#FFFFFF" />
                  <circle cx={cx + (i ? -14 : -6)} cy="228" r="5" fill="#FFFFFF" opacity=".9" />
                </g>
              </g>
            ))}

            <ellipse cx="230" cy="296" rx="38" ry="30" fill="#FFFFFF" />
            <ellipse cx="282" cy="296" rx="38" ry="30" fill="#FFFFFF" />
            <g fill="#9AA6BC"><circle cx="212" cy="292" r="3.5" /><circle cx="224" cy="304" r="3.5" /><circle cx="206" cy="306" r="3.5" /><circle cx="300" cy="292" r="3.5" /><circle cx="288" cy="304" r="3.5" /><circle cx="306" cy="306" r="3.5" /></g>
            <path d="M236 266 C 236 256 276 256 276 266 C 276 278 264 286 256 288 C 248 286 236 278 236 266 Z" fill="#F38BA3" />
            <ellipse cx="249" cy="264" rx="7" ry="3.5" fill="#FFFFFF" opacity=".6" />
            <path d="M256 288 L256 300 M256 300 Q 244 314 232 304 M256 300 Q 268 314 280 304" stroke="#2A3245" strokeWidth="6" strokeLinecap="round" fill="none" />
            <path className="m-tongue" d="M246 309 Q 256 326 266 309 Q 256 304 246 309 Z" fill="#FF7A93" />
            <g className="m-whisk" stroke="#B9C4D6" strokeWidth="4" strokeLinecap="round">
              <path d="M186 296 L136 288" /><path d="M188 308 L140 314" /><path d="M326 296 L376 288" /><path d="M324 308 L372 314" />
            </g>
          </g>

          <g className="m-book">
            <path d="M38 362 L256 384 L474 362 L474 520 L38 520 Z" fill="#FF8A1F" />
            <path d="M38 472 L474 472 L474 520 L38 520 Z" fill="#E86F00" />
            <path d="M56 348 Q 160 338 256 370 L256 512 Q 160 486 56 496 Z" fill="#FFFFFF" />
            <path d="M456 348 Q 352 338 256 370 L256 512 Q 352 486 456 496 Z" fill="#EEF3FB" />
            <path d="M256 370 L256 512" stroke="#C9D6EC" strokeWidth="5" />
            <text x="160" y="412" textAnchor="middle" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fontSize="31" fill="#1B2547" transform="rotate(4 160 406)">Resources</text>
            <g stroke="#C9D6EC" strokeWidth="8" strokeLinecap="round" transform="rotate(4 152 444)"><path d="M90 436 L218 436" /><path d="M90 458 L196 458" /></g>
            <g className="m-bolt"><circle cx="356" cy="420" r="30" fill="#DDF3FF" stroke="#1B2547" strokeWidth="9" /><path d="M342 410 a 16 16 0 0 1 16 -12" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" fill="none" /><path d="M378 444 L404 470" stroke="#1B2547" strokeWidth="14" strokeLinecap="round" /><path d="M380 446 L402 468" stroke="#FF8A1F" strokeWidth="7" strokeLinecap="round" /></g>
          </g>

          <g className="m-paws">
            <circle cx="78" cy="346" r="36" fill="#F6F8FC" />
            <circle cx="434" cy="346" r="36" fill="#F6F8FC" />
            <g fill="#3A4258"><circle cx="62" cy="330" r="5" /><circle cx="94" cy="326" r="4.5" /><circle cx="418" cy="326" r="4.5" /><circle cx="450" cy="330" r="5" /></g>
            <path d="M70 352 L70 368 M88 352 L88 368 M424 352 L424 368 M442 352 L442 368" stroke="#C9D6EC" strokeWidth="6" strokeLinecap="round" />
          </g>
        </svg>
      </button>
    </div>
  )
}
