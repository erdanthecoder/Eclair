// Quickzy (quickzy.web.app) plays Tədqiqat questions and flashcards as games.
// Everything goes in the link after "#", so nothing is uploaded and no Quickzy account is needed.
import { extractPairs, type Pair } from './autogen'

export const QUICKZY = 'https://quickzy.web.app'
type Q = { prompt: string; options: string[]; correct_index: number | null; kind?: string }

function b64url(s: string) {
  const bytes = new TextEncoder().encode(s)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/** How many game questions this would make (Quickzy needs at least 2). */
export function gameSize(cards: Pair[], qs: Q[] = []) {
  const mc = qs.filter(q => (q.kind ?? 'mcq') === 'mcq' && q.options.length >= 2 && q.correct_index !== null).length
  const backs = new Set(cards.map(c => c.def.trim().slice(0, 120))).size
  return mc + (backs >= 2 ? cards.length : 0)
}

export function quickzyLink(o: { title: string; subject?: string; id?: string; cards?: Pair[]; questions?: Q[] }) {
  const data = {
    t: o.title.slice(0, 90), s: o.subject?.slice(0, 60), i: o.id?.slice(0, 40),
    r: location.href.split('#')[0],
    q: (o.questions ?? []).filter(q => (q.kind ?? 'mcq') === 'mcq' && q.correct_index !== null && q.options.length >= 2).slice(0, 40)
      .map(q => ({ p: q.prompt.slice(0, 300), o: q.options.map(x => x.slice(0, 120)), a: q.correct_index })),
    c: (o.cards ?? []).slice(0, 40).map(c => ({ f: c.term.slice(0, 200), b: c.def.slice(0, 120) })),
  }
  return `${QUICKZY}/scientio#d=${b64url(JSON.stringify(data))}`
}

export const pairsFromNotes = (body: string) => extractPairs(body)
