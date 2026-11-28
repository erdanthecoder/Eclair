import { supabase } from './supabase'
export async function logStudy(userId: string, kind: 'quiz' | 'cards' | 'focus' | 'read', amount: number, subject?: string | null) {
  if (amount <= 0) return
  await supabase.from('edu_study_log').insert({ user_id: userId, kind, amount: Math.min(1000, Math.round(amount)), subject: subject ?? null })
}
