// Small "feel" helpers: confetti and haptics. All respect reduced-motion and fail silently.
const reduced = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function confetti(opts: { count?: number; x?: number; y?: number } = {}) {
  if (reduced()) return
  const c = document.createElement('canvas')
  c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:300'
  const dpr = window.devicePixelRatio || 1
  c.width = innerWidth * dpr; c.height = innerHeight * dpr
  document.body.appendChild(c)
  const ctx = c.getContext('2d'); if (!ctx) return c.remove()
  ctx.scale(dpr, dpr)
  const colors = ['#5b3df5', '#ffb547', '#ff6b4a', '#0f9d8a', '#ffd36e', '#a493ff', '#1f3b8a']
  const ox = opts.x ?? innerWidth / 2, oy = opts.y ?? innerHeight * .45
  const parts = Array.from({ length: opts.count ?? 120 }, () => ({
    x: ox, y: oy, vx: (Math.random() - .5) * 15, vy: -Math.random() * 14 - 4,
    r: Math.random() * 6 + 4, c: colors[(Math.random() * colors.length) | 0], a: Math.random() * 6, va: (Math.random() - .5) * .3,
  }))
  let f = 0
  const tick = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    for (const p of parts) {
      p.vy += .42; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - f / 130)
      ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore()
    }
    if (++f < 140) requestAnimationFrame(tick); else c.remove()
  }
  requestAnimationFrame(tick)
}

export function buzz(pattern: number | number[]) {
  try { if (!reduced()) navigator.vibrate?.(pattern) } catch { /* not supported */ }
}
export const haptic = { right: () => buzz(18), wrong: () => buzz([40, 50, 40]), tap: () => buzz(8) }

export function shuffle<T>(a: T[]): T[] {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}
