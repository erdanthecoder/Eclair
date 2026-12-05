// Tədqiqat "smart" engine — pure functions over the learner's own data.
// No black box: every number shown in the UI can be explained from these formulas.

export type AttemptRow = {
  score: number; total: number; created_at: string; missed: string[]; confident_wrong: string[]
  resource: { id: string; title: string; subject: string } | null
}
export type Exam = { id: string; subject: string; title: string; exam_date: string }
export type LogRow = { kind: 'quiz' | 'cards' | 'focus' | 'read'; amount: number; created_at: string; subject: string | null }

const DAY = 86400000
const daysBetween = (a: number, b: number) => Math.max(0, (b - a) / DAY)
export const daysUntil = (date: string) => Math.ceil((new Date(date + 'T23:59:59').getTime() - Date.now()) / DAY)

export type Mastery = {
  subject: string
  accuracy: number      // recency-weighted accuracy 0..1
  retention: number     // how much is still remembered 0..1 (forgetting curve)
  strength: number      // accuracy × retention blend, the headline number
  sessions: number
  lastDays: number | null
  examInDays: number | null
  priority: number
  lastResource: { id: string; title: string } | null
}

/**
 * Forgetting curve: retention halves every `halfLife` days, and each extra practice
 * session makes memories more durable (spacing effect), so halfLife grows with sessions.
 */
export function computeMastery(attempts: AttemptRow[], exams: Exam[]): Mastery[] {
  const now = Date.now()
  const by = new Map<string, AttemptRow[]>()
  for (const a of attempts) {
    if (!a.resource || !a.total) continue
    const s = a.resource.subject
    by.set(s, [...(by.get(s) ?? []), a])
  }
  for (const e of exams) if (!by.has(e.subject) && daysUntil(e.exam_date) >= 0) by.set(e.subject, [])

  const out: Mastery[] = []
  for (const [subject, list] of by) {
    let wsum = 0, acc = 0
    for (const a of list) {
      const age = daysBetween(new Date(a.created_at).getTime(), now)
      const w = Math.exp(-age / 21)
      wsum += w; acc += w * (a.score / a.total)
    }
    const accuracy = wsum ? acc / wsum : 0
    const last = list.length ? Math.max(...list.map(a => new Date(a.created_at).getTime())) : null
    const lastDays = last ? daysBetween(last, now) : null
    const halfLife = 3 + 4 * Math.min(list.length, 6)
    const retention = lastDays === null ? 0 : Math.pow(0.5, lastDays / halfLife)
    const strength = list.length ? accuracy * (0.35 + 0.65 * retention) : 0
    const upcoming = exams.filter(e => e.subject === subject).map(e => daysUntil(e.exam_date)).filter(d => d >= 0).sort((a, b) => a - b)
    const examInDays = upcoming.length ? upcoming[0] : null
    const urgency = examInDays === null ? 1 : 1 + 6 / (examInDays + 1)
    const lastA = [...list].sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
    out.push({
      subject, accuracy, retention, strength, sessions: list.length, lastDays, examInDays,
      // no data ≠ no knowledge: unstarted subjects use a neutral 50% prior for ranking
      priority: (1 - (list.length ? strength : .5)) * urgency,
      lastResource: lastA?.resource ? { id: lastA.resource.id, title: lastA.resource.title } : null,
    })
  }
  return out.sort((a, b) => b.priority - a.priority)
}

/** Latest attempt per resource decides what is still "missed". Misconceptions = sure but wrong. */
export function openMistakes(attempts: AttemptRow[]) {
  const seen = new Set<string>()
  const missed: string[] = [], misconceptions: string[] = []
  for (const a of [...attempts].sort((x, y) => y.created_at.localeCompare(x.created_at))) {
    if (!a.resource || seen.has(a.resource.id)) continue
    seen.add(a.resource.id)
    missed.push(...(a.missed ?? []))
    misconceptions.push(...(a.confident_wrong ?? []))
  }
  return { missed: Array.from(new Set(missed)), misconceptions: Array.from(new Set(misconceptions)) }
}

/** Points per day: a question answered = 1, a card reviewed = .5, a focus minute = .4 */
function points(r: LogRow) { return r.kind === 'quiz' ? r.amount : r.kind === 'cards' ? r.amount * .5 : r.kind === 'focus' ? r.amount * .4 : 1 }
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`

export function activity(log: LogRow[], weeks = 18) {
  const per = new Map<string, number>()
  for (const r of log) { const k = dayKey(new Date(r.created_at)); per.set(k, (per.get(k) ?? 0) + points(r)) }
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const start = new Date(today); start.setDate(start.getDate() - (weeks * 7 - 1) - start.getDay())
  const cells: { date: Date; level: number; pts: number }[] = []
  for (let d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) {
    const pts = per.get(dayKey(d)) ?? 0
    cells.push({ date: new Date(d), pts, level: pts === 0 ? 0 : pts < 6 ? 1 : pts < 16 ? 2 : pts < 31 ? 3 : 4 })
  }
  // streak: consecutive active days ending today (or yesterday, so it isn't "lost" before you study today)
  let streak = 0
  const d = new Date(today)
  if (!per.get(dayKey(d))) d.setDate(d.getDate() - 1)
  while (per.get(dayKey(d))) { streak++; d.setDate(d.getDate() - 1) }
  const todayPts = per.get(dayKey(today)) ?? 0
  const weekMinutes = Math.round(log.filter(r => Date.now() - new Date(r.created_at).getTime() < 7 * DAY)
    .reduce((m, r) => m + (r.kind === 'focus' ? r.amount : r.kind === 'quiz' ? r.amount * .75 : r.kind === 'cards' ? r.amount * .15 : 3), 0))
  return { cells, streak, todayPts, weekMinutes }
}

export type PlanItem = { id: string; kind: 'misconceptions' | 'cards' | 'practice' | 'missed' | 'focus' | 'explore'; title: string; sub: string; minutes: number; href?: string }

export function buildPlan(opts: { due: number; fresh: number; mistakes: { missed: string[]; misconceptions: string[] }; mastery: Mastery[]; todayPts: number }): PlanItem[] {
  const { due, fresh, mistakes, mastery } = opts
  const items: PlanItem[] = []
  const mis = mistakes.misconceptions.length
  if (mis) items.push({ id: 'mis', kind: 'misconceptions', title: `Fix ${mis} misconception${mis > 1 ? 's' : ''}`, sub: 'You were sure, but wrong. Fixing these first gives the biggest gains.', minutes: Math.max(2, Math.round(mis * 1.2)), href: '/revise?tab=missed' })
  const cards = Math.min(due + Math.min(fresh, 10), 60)
  if (cards) items.push({ id: 'cards', kind: 'cards', title: `Review ${cards} flashcard${cards > 1 ? 's' : ''}`, sub: due ? `${due} due now. They're about to slip from memory.` : 'New cards from your saved resources.', minutes: Math.max(2, Math.round(cards * .15)), href: '/revise' })
  const top = mastery.filter(m => m.strength < .85).slice(0, 2)
  for (const m of top) {
    const why = m.examInDays !== null
      ? `Exam in ${m.examInDays} day${m.examInDays === 1 ? '' : 's'}, memory at ${Math.round(m.strength * 100)}%`
      : m.lastDays !== null && m.retention < .6 ? `Fading: last practised ${Math.round(m.lastDays)} days ago` : `Memory ${Math.round(m.strength * 100)}%`
    items.push({
      id: `p-${m.subject}`, kind: 'practice', title: `Practise ${m.subject}`, sub: why, minutes: 10,
      href: m.lastResource ? `/r/${m.lastResource.id}?mode=quiz` : `/discover?subject=${encodeURIComponent(m.subject)}`,
    })
  }
  const rest = mistakes.missed.length - mis
  if (rest > 0) items.push({ id: 'missed', kind: 'missed', title: `Retry ${rest} missed question${rest > 1 ? 's' : ''}`, sub: 'Including lucky guesses, which still count as not-yet-learned.', minutes: Math.max(2, Math.round(rest)), href: '/revise?tab=missed' })
  if (items.length === 0) items.push({ id: 'explore', kind: 'explore', title: 'Find something to learn', sub: 'Save resources from Discover and your plan builds itself.', minutes: 5, href: '/discover' })
  items.push({ id: 'focus', kind: 'focus', title: 'One Focus session', sub: '25 minutes, notifications off, phone away.', minutes: 25 })
  return items
}

export function headline(mastery: Mastery[], streak: number, planMinutes: number): string {
  const urgent = mastery.find(m => m.examInDays !== null && m.examInDays <= 14)
  if (urgent && urgent.strength < .7) return `Your ${urgent.subject} exam is in ${urgent.examInDays} day${urgent.examInDays === 1 ? '' : 's'} and it's at ${Math.round(urgent.strength * 100)}%, so today starts there.`
  const fading = mastery.find(m => m.sessions > 0 && m.retention < .5)
  if (fading) return `${fading.subject} is fading from memory. A ${Math.min(15, planMinutes)}-minute refresh now saves hours later.`
  if (streak >= 2) return `${streak}-day streak. About ${planMinutes} minutes today keeps it alive.`
  return `Your plan for today takes about ${planMinutes} minutes. Small, daily, done.`
}
