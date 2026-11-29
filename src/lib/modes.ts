export type Mode = 'auto' | 'paper' | 'midnight' | 'chalk'
const KEY = 'revisedu-mode'

export function getMode(): Mode {
  try {
    const m = localStorage.getItem(KEY)
    if (m === 'paper' || m === 'midnight' || m === 'chalk' || m === 'auto') return m
  } catch { /* storage blocked */ }
  return 'auto'
}

function resolve(m: Mode): Exclude<Mode, 'auto'> {
  if (m !== 'auto') return m
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'midnight' : 'paper'
}

export function applyMode(m: Mode = getMode()) {
  const el = document.documentElement
  const next = resolve(m)
  const swap = () => { el.dataset.mode = next }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
  if (el.dataset.mode && el.dataset.mode !== next && doc.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) doc.startViewTransition(swap)
  else swap()
  const meta = document.querySelector('meta[name="theme-color"]')
  meta?.setAttribute('content', next === 'paper' ? '#f6f1e7' : next === 'midnight' ? '#0d0b18' : '#1d3530')
}

export function setMode(m: Mode) {
  try { localStorage.setItem(KEY, m) } catch { /* ignore */ }
  applyMode(m)
  window.dispatchEvent(new CustomEvent('revisedu-mode', { detail: m }))
}

export function watchSystemMode() {
  window.addEventListener('storage', e => { if (e.key === KEY) { const m = getMode(); applyMode(m); window.dispatchEvent(new CustomEvent('revisedu-mode', { detail: m })) } })
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => { if (getMode() === 'auto') applyMode('auto') })
}

export const MODES: { id: Mode; label: string; hint: string; colors: [string, string, string, string] }[] = [
  { id: 'paper', label: 'Paper', hint: 'Warm study notebook', colors: ['#f6f1e7', '#5b3df5', '#ffe066', '#ff6b4a'] },
  { id: 'midnight', label: 'Midnight', hint: 'Late-night revision', colors: ['#0d0b18', '#a493ff', '#ffcf4a', '#29243f'] },
  { id: 'chalk', label: 'Chalkboard', hint: 'Classroom vibes', colors: ['#1d3530', '#ffe08a', '#f3f6ee', '#8ee6cf'] },
  { id: 'auto', label: 'Auto', hint: 'Follows your device', colors: ['#f6f1e7', '#0d0b18', '#5b3df5', '#a493ff'] },
]
