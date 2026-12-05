import { supabase } from './supabase'

export type Role = 'admin' | 'teacher' | 'student'
export type MyOrg = { id: string; name: string; city: string | null; country: string | null; verified: boolean; accent: string; role: Role; requested: boolean; members: number; visitor?: boolean }
export type Org = { id: string; name: string; city: string | null; country: string | null; website: string | null; about: string | null; accent: string; verified: boolean; verified_at: string | null; verify_requested_at: string | null; created_by: string; created_at: string }
export type Klass = { id: string; org_id: string; name: string; subject: string | null; teacher_id: string; created_at: string }
export type Member = { user_id: string; role: Role; joined_at: string; profile: { id: string; display_name: string; avatar_url: string | null; teacher_verified: boolean } | null }
export type Seat = { id: string; org_id: string; class_id: string | null; full_name: string; code: string; user_id: string | null; created_at: string; last_used_at: string | null; revoked: boolean }
export type LeagueRow = { id: string; name: string; avatar: string | null; xp: number }
export type Assignment = { id: string; resource_id: string; title: string; subject: string; note: string | null; due_at: string | null; class: string; org: string; verified: boolean; teacher: string | null; created_at: string }

const rpc = async <T,>(fn: string, args?: Record<string, unknown>): Promise<T> => {
  const { data, error } = await supabase.rpc(fn, args)
  if (error) throw new Error(error.message)
  return data as T
}

export const myOrgs = () => rpc<MyOrg[]>('edu_my_orgs')
export const createOrg = (name: string, city: string, country: string) => rpc<string>('edu_create_org', { p_name: name, p_city: city, p_country: country })
export const joinWithCode = (code: string) => rpc<{ org: string; class?: string; name: string; class_name?: string; role: Role }>('edu_join', { p_code: code })
export const orgCodes = (o: string) => rpc<{ student: string; staff: string | null; classes: Record<string, string> }>('edu_org_codes', { o })
export const newOrgCode = (o: string, which: 'student' | 'staff') => rpc<void>('edu_new_code', { o, which })
export const setRole = (o: string, u: string, r: Role) => rpc<void>('edu_set_role', { o, u, r })
export const requestVerify = (o: string) => rpc<void>('edu_request_verify', { o })
export const verifyOrg = (o: string, v: boolean) => rpc<void>('edu_verify_org', { o, v })
export const createClass = (o: string, name: string, subject: string) => rpc<string>('edu_create_class', { o, p_name: name, p_subject: subject })
export const assign = (k: string, r: string, note: string, due: string | null) => rpc<string>('edu_assign', { k, r, p_note: note, p_due: due })
export const makeSeats = (o: string, k: string | null, names: string[]) => rpc<Seat[]>('edu_make_seats', { o, k, names })
export const newSeatCode = (s: string) => rpc<string>('edu_new_seat_code', { s })
export const league = (o: string, k?: string | null) => rpc<LeagueRow[]>('edu_league', { o, k: k ?? null })
export const myAssignments = () => rpc<Assignment[]>('edu_my_assignments')

export async function getOrg(id: string) {
  const { data, error } = await supabase.from('edu_orgs').select('id, name, city, country, website, about, accent, verified, verified_at, verify_requested_at, created_by, created_at').eq('id', id).maybeSingle()
  if (error) throw new Error(error.message)
  return data as Org | null
}
export async function getMembers(o: string) {
  const { data, error } = await supabase.from('edu_org_members').select('user_id, role, joined_at, profile:edu_profiles!edu_org_members_user_id_profiles_fkey(id, display_name, avatar_url, teacher_verified)').eq('org_id', o).order('joined_at')
  if (error) throw new Error(error.message)
  return (data ?? []) as unknown as Member[]
}
export async function getClasses(o: string) {
  const { data, error } = await supabase.from('edu_classes').select('id, org_id, name, subject, teacher_id, created_at').eq('org_id', o).order('name')
  if (error) throw new Error(error.message)
  return (data ?? []) as Klass[]
}
export async function getClassMembers(k: string) {
  const { data, error } = await supabase.from('edu_class_members').select('user_id').eq('class_id', k)
  if (error) throw new Error(error.message)
  return (data ?? []).map(r => r.user_id as string)
}
export async function getClassWork(k: string) {
  const { data, error } = await supabase.from('edu_assignments').select('id, note, due_at, created_at, resource:edu_resources(id, title, subject)').eq('class_id', k).order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []) as unknown as { id: string; note: string | null; due_at: string | null; created_at: string; resource: { id: string; title: string; subject: string } | null }[]
}
export async function getSeats(o: string) {
  const { data, error } = await supabase.from('edu_seats').select('*').eq('org_id', o).order('created_at', { ascending: false })
  if (error) throw new Error(error.message)
  return (data ?? []) as Seat[]
}

/** "ABCDE12345" -> "ABCDE-12345" so it is easy to read off a card. */
export const fmtCard = (c: string) => c.length === 10 ? `${c.slice(0, 5)}-${c.slice(5)}` : c
export const crest = (name: string) => name.split(/\s+/).filter(w => /^[A-Za-z]/.test(w) && !/^(of|the|and|for|de|la)$/i.test(w)).slice(0, 2).map(w => w[0].toUpperCase()).join('') || name.slice(0, 2).toUpperCase()

/** Where the printed QR code sends students. */
export const cardLink = (code: string) => `https://tedqiqat.web.app/signin?card=${code}`
