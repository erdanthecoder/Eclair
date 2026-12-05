// Tədqiqat game rules: XP → levels, and achievements. Pure functions, easy to reason about.
export type GameStats = {
  xp: number; today: number; quizzes: number; perfect: number; cards: number
  focus_min: number; notes: number; created: number; mastered_cards: number
}
export const EMPTY_STATS: GameStats = { xp: 0, today: 0, quizzes: 0, perfect: 0, cards: 0, focus_min: 0, notes: 0, created: 0, mastered_cards: 0 }
export const DAILY_GOAL = 100

/** Total XP needed to reach a level: 0, 100, 300, 600, 1000, 1500 … */
export const xpForLevel = (level: number) => 50 * level * (level - 1)
export function levelOf(xp: number) {
  let level = 1
  while (xpForLevel(level + 1) <= xp) level++
  const floor = xpForLevel(level), ceil = xpForLevel(level + 1)
  return { level, into: xp - floor, span: ceil - floor, toNext: ceil - xp, progress: (xp - floor) / (ceil - floor) }
}
const TITLES = ['Beginner', 'Learner', 'Explorer', 'Scholar', 'Thinker', 'Expert', 'Master', 'Sage', 'Genius', 'Legend']
export const titleOf = (level: number) => TITLES[Math.min(level, TITLES.length) - 1]

export type Achievement = { id: string; icon: string; title: string; desc: string; value: (s: GameStats, streak: number, level: number) => number; goal: number }
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'first-quiz', icon: '🎯', title: 'First steps', desc: 'Finish your first quiz', value: s => s.quizzes, goal: 1 },
  { id: 'note-1', icon: '📝', title: 'Note taker', desc: 'Write your first note', value: s => s.notes, goal: 1 },
  { id: 'streak-3', icon: '🔥', title: 'On fire', desc: 'Study 3 days in a row', value: (_, st) => st, goal: 3 },
  { id: 'perfect', icon: '💯', title: 'Flawless', desc: 'Score 100% on a quiz', value: s => s.perfect, goal: 1 },
  { id: 'cards-100', icon: '🃏', title: 'Card shark', desc: 'Review 100 flashcards', value: s => s.cards, goal: 100 },
  { id: 'focus-60', icon: '🧘', title: 'Deep focus', desc: 'Spend 60 minutes in Focus mode', value: s => s.focus_min, goal: 60 },
  { id: 'creator', icon: '✍️', title: 'Creator', desc: 'Make your own resource', value: s => s.created, goal: 1 },
  { id: 'quiz-10', icon: '⚡', title: 'Quiz machine', desc: 'Finish 10 quizzes', value: s => s.quizzes, goal: 10 },
  { id: 'stuck', icon: '🧠', title: 'It stuck', desc: 'Get 10 flashcards into long-term memory', value: s => s.mastered_cards, goal: 10 },
  { id: 'streak-7', icon: '🏆', title: 'Unstoppable', desc: 'Study 7 days in a row', value: (_, st) => st, goal: 7 },
  { id: 'notes-10', icon: '📚', title: 'Scribe', desc: 'Write 10 notes', value: s => s.notes, goal: 10 },
  { id: 'level-5', icon: '🎓', title: 'Thinker', desc: 'Reach level 5', value: (_, __, lv) => lv, goal: 5 },
]
export function achievementState(s: GameStats, streak: number) {
  const { level } = levelOf(s.xp)
  return ACHIEVEMENTS.map(a => { const v = a.value(s, streak, level); return { ...a, current: Math.min(v, a.goal), unlocked: v >= a.goal } })
}

export const XP_RULES = { quiz: 10, cards: 3, focus: 2, read: 15, note: 5, create: 30 } as const
