import { supabase } from './supabase'
import type { Pair } from './autogen'
import type { GenMcq } from '../components/NotesMagic'

export type Note = { id: string; user_id: string; resource_id: string | null; title: string; body: string; pinned: boolean; created_at: string; updated_at: string }

/** The learner's note for one resource, or null if they haven't written one yet. */
export async function getResourceNote(userId: string, resourceId: string) {
  const { data, error } = await supabase.from('edu_notes').select('*').eq('user_id', userId).eq('resource_id', resourceId).maybeSingle()
  if (error) throw error
  return data as Note | null
}

/** Creates the note for a resource the first time it's needed (safe if two tabs race). */
export async function ensureResourceNote(userId: string, resourceId: string, title: string) {
  const existing = await getResourceNote(userId, resourceId)
  if (existing) return { note: existing, created: false }
  const { data, error } = await supabase.from('edu_notes').insert({ user_id: userId, resource_id: resourceId, title: title.slice(0, 160) || 'My notes' }).select('*').single()
  if (error) {
    if (error.code === '23505') return { note: (await getResourceNote(userId, resourceId))!, created: false }
    throw error
  }
  return { note: data as Note, created: true }
}

export async function saveNote(id: string, patch: Partial<Pick<Note, 'title' | 'body' | 'pinned'>>) {
  const { error } = await supabase.from('edu_notes').update(patch).eq('id', id)
  if (error) throw error
}

/** A private revision resource made from a note (created once, then reused). */
export async function createRevision(userId: string, title: string, subject: string, body: string) {
  const { data, error } = await supabase.from('edu_resources').insert({
    author_id: userId, title: `${title} (my revision)`.slice(0, 160), subject, kind: 'revision', visibility: 'private',
    summary: 'Made from my notes.', body,
  }).select('id').single()
  if (error) throw error
  return data.id as string
}
export async function addCardsTo(resourceId: string, cards: Pair[]) {
  const { count } = await supabase.from('edu_flashcards').select('id', { count: 'exact', head: true }).eq('resource_id', resourceId)
  const { error } = await supabase.from('edu_flashcards').insert(cards.map((c, i) => ({ resource_id: resourceId, front: c.term, back: c.def, position: (count ?? 0) + i })))
  if (error) throw error
}
export async function addQuestionsTo(resourceId: string, mcqs: GenMcq[]) {
  const { count } = await supabase.from('edu_questions').select('id', { count: 'exact', head: true }).eq('resource_id', resourceId)
  const { error } = await supabase.from('edu_questions').insert(mcqs.map((m, i) => ({ resource_id: resourceId, kind: 'mcq', prompt: m.prompt, options: m.options, correct_index: m.correct_index, explanation: m.explanation, position: (count ?? 0) + i })))
  if (error) throw error
}

/** Adds a highlighted passage to the learner's note for a resource. */
export async function appendQuote(userId: string, resourceId: string, resourceTitle: string, quote: string) {
  const { note, created } = await ensureResourceNote(userId, resourceId, resourceTitle)
  const clean = quote.replace(/\s+/g, ' ').trim().slice(0, 600)
  const body = (note.body.trim() ? note.body.trimEnd() + '\n\n' : '') + '> ' + clean + '\n'
  await saveNote(note.id, { body })
  return { created }
}
