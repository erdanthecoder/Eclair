// How well does this learner know this resource? Blends reading, quiz results and flashcard memory.
export type MasteryRow = { resource_id: string; quiz: number; quiz_taken: boolean; cards: number; cards_total: number; cards_seen: number; has_read: boolean }
export type StepId = 'learn' | 'notes' | 'practise' | 'cards' | 'mastered'

export function masteryOf(m: MasteryRow | undefined, opts: { hasBody?: boolean; hasQuestions?: boolean; hasCards?: boolean } = {}) {
  const hasBody = opts.hasBody ?? true
  const hasQuestions = opts.hasQuestions ?? true
  const hasCards = opts.hasCards ?? ((m?.cards_total ?? 0) > 0)
  const parts: [number, number][] = []          // [weight, value]
  if (hasBody) parts.push([0.15, m?.has_read ? 1 : 0])
  if (hasQuestions) parts.push([0.5, m?.quiz ?? 0])
  if (hasCards) parts.push([0.35, m?.cards ?? 0])
  const w = parts.reduce((s, p) => s + p[0], 0)
  const value = w ? parts.reduce((s, p) => s + p[0] * p[1], 0) / w : 0
  return { value, pct: Math.round(value * 100), stage: stageOf(value, !!m) }
}

export function stageOf(v: number, started: boolean) {
  if (!started || v === 0) return { label: 'Not started', tone: 'new' }
  if (v < 0.35) return { label: 'Learning', tone: 'learn' }
  if (v < 0.7) return { label: 'Practising', tone: 'practise' }
  if (v < 0.9) return { label: 'Almost there', tone: 'almost' }
  return { label: 'Mastered', tone: 'mastered' }
}

/** The single best next thing to do with this resource. */
export function nextStep(m: MasteryRow | undefined, o: { hasBody: boolean; hasQuestions: boolean; hasCards: boolean; hasNote: boolean }): { id: StepId; label: string; why: string } {
  if (o.hasBody && !m?.has_read) return { id: 'learn', label: 'Read the explanation', why: 'Start by understanding the topic.' }
  if (o.hasBody && !o.hasNote) return { id: 'notes', label: 'Write your notes', why: 'Putting it in your own words makes it stick.' }
  if (o.hasQuestions && (!m?.quiz_taken || m.quiz < 0.8)) return { id: 'practise', label: m?.quiz_taken ? 'Practise again' : 'Test yourself', why: m?.quiz_taken ? `Your last score was ${Math.round((m.quiz) * 100)}%. Aim for 80%+.` : 'Find out what you really know.' }
  if (o.hasCards && (m?.cards ?? 0) < 0.8) return { id: 'cards', label: 'Review flashcards', why: 'Lock it into long-term memory.' }
  return { id: 'mastered', label: 'Mastered', why: 'Brilliant. Come back in a few days to keep it fresh.' }
}
