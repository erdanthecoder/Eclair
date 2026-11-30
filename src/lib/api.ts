import { supabase } from './supabase'
import type { Resource } from './types'

// The author link must be named explicitly: saves, ratings and attempts also link resources to profiles.
export const RES_SELECT = '*, author:edu_profiles!edu_resources_author_id_fkey(*)'

export async function fetchResources(build: (q: ReturnType<typeof base>) => ReturnType<typeof base>) {
  const { data, error } = await build(base())
  if (error) throw error
  return (data ?? []) as unknown as Resource[]
}
function base() { return supabase.from('edu_resources').select(RES_SELECT) }

export async function dueCount(userId: string) {
  const { count } = await supabase.from('edu_card_progress').select('card_id', { count: 'exact', head: true })
    .eq('user_id', userId).lte('due_at', new Date().toISOString())
  return count ?? 0
}
