// Turn a creator's own notes into study material — no AI service needed, nothing leaves the browser.
export type Pair = { term: string; def: string }

const clean = (s: string) => s.replace(/\*\*|__|`/g, '').replace(/^[-*+]\s+|^\d+[.)]\s+/, '').trim()

export function extractPairs(md: string): Pair[] {
  const out: Pair[] = []
  const lines = md.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i].trim()
    if (!raw || raw.startsWith('#') || raw.startsWith('$$')) continue
    // markdown tables with 2+ columns: first column = term, second = definition
    if (raw.startsWith('|')) {
      const cells = raw.split('|').slice(1, -1).map(c => clean(c))
      const next = (lines[i + 1] ?? '').trim()
      if (/^\|?\s*:?-{2,}/.test(next)) continue            // header row
      if (cells.every(c => /^:?-{2,}:?$/.test(c))) continue // separator row
      if (cells.length >= 2 && cells[0] && cells[1]) out.push({ term: cells[0], def: cells[1] })
      continue
    }
    // **Term**: definition  /  Term — definition  /  Term - definition  /  Term: definition
    const bold = /^(?:[-*+]\s+|\d+[.)]\s+)?\*\*(.{1,60}?)\*\*\s*[:\-–—=]\s*(.{3,})$/.exec(raw)
    const plain = /^(?:[-*+]\s+|\d+[.)]\s+)?([^:\-–—=]{1,50}?)\s*(?::|\s[-–—]\s)\s*(.{3,})$/.exec(raw)
    const m = bold ?? plain
    if (!m) continue
    const term = clean(m[1]), def = clean(m[2])
    if (term.split(/\s+/).length > 6 || def.split(/\s+/).length < 2 || /https?:|^\/\//.test(term + ' ' + def.slice(0, 2)) || /^\/\//.test(def)) continue
    out.push({ term, def })
  }
  const seen = new Set<string>()
  return out.filter(p => { const k = p.term.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true }).slice(0, 40)
}

function shuffle<T>(a: T[]) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

/** Distractors are chosen from terms whose definitions share the most words — harder, more realistic wrong answers. */
export function makeMcqs(pairs: Pair[], max = 12) {
  if (pairs.length < 4) return []
  const words = (s: string) => new Set(s.toLowerCase().split(/\W+/).filter(w => w.length > 3))
  return shuffle(pairs).slice(0, max).map(p => {
    const pw = words(p.def)
    const others = pairs.filter(o => o !== p)
      .map(o => ({ o, sim: [...words(o.def)].filter(w => pw.has(w)).length + Math.random() * .5 }))
      .sort((a, b) => b.sim - a.sim).slice(0, 3).map(x => x.o.term)
    const options = shuffle([p.term, ...others])
    return {
      prompt: `Which term matches this description?\n\n> ${p.def}`,
      options, correct_index: options.indexOf(p.term), explanation: `**${p.term}**: ${p.def}`,
    }
  })
}
