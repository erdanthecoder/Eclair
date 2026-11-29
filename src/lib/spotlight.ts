// One global listener: cards under the pointer get a soft spotlight and a subtle 3D tilt.
export function installSpotlight() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(hover: none)').matches) return () => {}
  let last: HTMLElement | null = null
  const reset = (el: HTMLElement) => { el.style.removeProperty('--rx'); el.style.removeProperty('--ry') }
  const onMove = (e: PointerEvent) => {
    const el = (e.target as HTMLElement)?.closest?.('.card.hover, .plan, .stat-card') as HTMLElement | null
    if (last && last !== el) reset(last)
    last = el
    if (!el) return
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    el.style.setProperty('--px', `${x * 100}%`)
    el.style.setProperty('--py', `${y * 100}%`)
    if (el.classList.contains('hover')) {
      el.style.setProperty('--rx', `${(0.5 - y) * 5}deg`)
      el.style.setProperty('--ry', `${(x - 0.5) * 6}deg`)
    }
  }
  const onLeave = () => { if (last) reset(last); last = null }
  window.addEventListener('pointermove', onMove, { passive: true })
  document.addEventListener('pointerleave', onLeave)
  return () => { window.removeEventListener('pointermove', onMove); document.removeEventListener('pointerleave', onLeave) }
}
