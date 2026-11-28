// Lightweight SM-2 spaced repetition.
export type Grade = 0 | 1 | 2 | 3 // again, hard, good, easy
export type Progress = { ease: number; interval_days: number; reps: number }

export function schedule(p: Progress | null, g: Grade): Progress & { due_at: string } {
  let ease = p?.ease ?? 2.5
  let interval = p?.interval_days ?? 0
  let reps = p?.reps ?? 0
  if (g === 0) { reps = 0; interval = 10 / 1440 /* 10 minutes */ ; ease = Math.max(1.3, ease - 0.2) }
  else {
    reps += 1
    if (reps === 1) interval = g === 3 ? 3 : 1
    else if (reps === 2) interval = g === 1 ? 3 : 6
    else interval = interval * (g === 1 ? 1.2 : g === 3 ? ease * 1.3 : ease)
    ease = Math.max(1.3, ease + (g === 1 ? -0.15 : g === 3 ? 0.15 : 0))
  }
  const due = new Date(Date.now() + interval * 86400000).toISOString()
  return { ease, interval_days: interval, reps, due_at: due }
}
