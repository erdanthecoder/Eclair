// Free, on-device AI using the browser's built-in model (Chrome's Prompt API, `LanguageModel`).
// Runs entirely on the student's computer: no account, no key, no cost. Not available on phones.
import type { Pair } from './autogen'
import type { GenMcq } from '../components/NotesMagic'

type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available'
type Session = { prompt: (input: string, opts?: Record<string, unknown>) => Promise<string>; destroy: () => void }
type LM = {
  availability: (opts?: Record<string, unknown>) => Promise<Availability>
  create: (opts?: Record<string, unknown>) => Promise<Session>
}
const LANG = { expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] }

function api(): LM | null {
  const g = globalThis as unknown as { LanguageModel?: LM }
  return g.LanguageModel ?? null
}

export type AiStatus = 'unsupported' | 'unavailable' | 'needs-download' | 'downloading' | 'ready'
export async function aiStatus(): Promise<AiStatus> {
  const lm = api()
  if (!lm) return 'unsupported'
  try {
    const a = await lm.availability(LANG)
    return a === 'available' ? 'ready' : a === 'downloadable' ? 'needs-download' : a === 'downloading' ? 'downloading' : 'unavailable'
  } catch { return 'unavailable' }
}

const SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['flashcards', 'questions'],
  properties: {
    flashcards: {
      type: 'array',
      items: { type: 'object', additionalProperties: false, required: ['front', 'back'], properties: { front: { type: 'string' }, back: { type: 'string' } } },
    },
    questions: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false, required: ['question', 'options', 'answer', 'explanation'],
        properties: {
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          answer: { type: 'integer' },
          explanation: { type: 'string' },
        },
      },
    },
  },
}

const SYSTEM = `You are a careful teacher who writes revision material for school students aged 11 to 18.
You only use facts that appear in the student's notes. You never invent facts.
Flashcards: the front is a short key term or question, the back is a clear, correct answer in one or two sentences.
Multiple-choice questions: exactly 4 options, exactly one correct, three believable wrong options from the same topic. "answer" is the index (0 to 3) of the correct option. The explanation says in one sentence why the answer is right.
Write in simple, friendly English. Reply with JSON only.`

/** Generates flashcards and questions from notes. `onProgress` reports the one-time model download (0 to 1). */
export async function generateFromNotes(notes: string, onProgress?: (p: number) => void, signal?: AbortSignal): Promise<{ cards: Pair[]; mcqs: GenMcq[] }> {
  const lm = api()
  if (!lm) throw new Error('This browser has no built-in AI.')
  const session = await lm.create({
    ...LANG,
    signal,
    initialPrompts: [{ role: 'system', content: SYSTEM }],
    monitor(m: EventTarget) {
      m.addEventListener('downloadprogress', e => onProgress?.((e as unknown as { loaded: number }).loaded))
    },
  })
  try {
    const text = notes.replace(/\n{3,}/g, '\n\n').slice(0, 6000)
    const raw = await session.prompt(
      `Here are my notes:\n\n"""\n${text}\n"""\n\nMake up to 10 flashcards and up to 6 multiple-choice questions from these notes. Reply as JSON with "flashcards" (front, back) and "questions" (question, options, answer, explanation).`,
      { responseConstraint: SCHEMA, omitResponseConstraintInput: true, signal },
    )
    return clean(JSON.parse(raw))
  } finally {
    session.destroy()
  }
}

/** Never trust model output blindly: trim, de-duplicate and drop anything malformed. */
function clean(data: { flashcards?: { front?: string; back?: string }[]; questions?: { question?: string; options?: string[]; answer?: number; explanation?: string }[] }) {
  const seen = new Set<string>()
  const cards: Pair[] = (data.flashcards ?? [])
    .map(c => ({ term: String(c.front ?? '').trim().slice(0, 200), def: String(c.back ?? '').trim().slice(0, 600) }))
    .filter(c => c.term && c.def && !seen.has(c.term.toLowerCase()) && seen.add(c.term.toLowerCase()))
    .slice(0, 12)
  const mcqs: GenMcq[] = (data.questions ?? [])
    .map(q => {
      const options = (q.options ?? []).map(o => String(o).trim().slice(0, 200)).filter(Boolean)
      return { prompt: String(q.question ?? '').trim().slice(0, 500), options, correct_index: Number(q.answer), explanation: String(q.explanation ?? '').trim().slice(0, 400) }
    })
    .filter(q => q.prompt && q.options.length === 4 && new Set(q.options.map(o => o.toLowerCase())).size === 4 && Number.isInteger(q.correct_index) && q.correct_index >= 0 && q.correct_index < 4)
    .slice(0, 8)
  return { cards, mcqs }
}
