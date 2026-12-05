// Sign in with the code printed on a student ID card.
// The first time a code is used, a Tədqiqat account is made for that student and they join their school and class.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const wait = (ms: number) => new Promise(r => setTimeout(r, ms))

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405)
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  let body: { code?: string } = {}
  try { body = await req.json() } catch { /* empty */ }
  const code = String(body.code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '')
  if (code.length !== 10) { await wait(500); return json({ error: 'A card code has 10 letters and numbers.' }, 400) }

  const { data: seat } = await admin.from('edu_seats').select('*').eq('code', code).maybeSingle()
  if (!seat || seat.revoked) { await wait(800); return json({ error: 'That code is not right, or your teacher has turned it off. Check your card.' }, 404) }

  const { data: org } = await admin.from('edu_orgs').select('name').eq('id', seat.org_id).single()
  let userId: string | null = seat.user_id
  let email = `s-${seat.id}@students.scientio.invalid`

  if (userId) {
    const { data: u } = await admin.auth.admin.getUserById(userId)
    if (!u?.user) userId = null
    else email = u.user.email ?? email
  }
  if (!userId) {
    const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true, user_metadata: { full_name: seat.full_name, card: true } })
    if (error || !data.user) {
      // the account may exist already (half-finished first sign-in)
      const { data: list } = await admin.from('edu_seats').select('user_id').eq('id', seat.id).single()
      if (!list?.user_id) return json({ error: 'Could not make your account. Try again in a minute.' }, 500)
      userId = list.user_id
    } else userId = data.user.id
    await admin.from('edu_profiles').upsert({ id: userId, display_name: seat.full_name.slice(0, 60), school: org?.name ?? null }, { onConflict: 'id', ignoreDuplicates: true })
    await admin.from('edu_seats').update({ user_id: userId }).eq('id', seat.id)
  }
  await admin.from('edu_org_members').upsert({ org_id: seat.org_id, user_id: userId, role: 'student' }, { onConflict: 'org_id,user_id', ignoreDuplicates: true })
  if (seat.class_id) await admin.from('edu_class_members').upsert({ class_id: seat.class_id, user_id: userId }, { onConflict: 'class_id,user_id', ignoreDuplicates: true })

  const { data: link, error: le } = await admin.auth.admin.generateLink({ type: 'magiclink', email })
  if (le || !link?.properties?.hashed_token) return json({ error: 'Could not sign you in. Try again.' }, 500)
  await admin.from('edu_seats').update({ last_used_at: new Date().toISOString() }).eq('id', seat.id)
  return json({ token_hash: link.properties.hashed_token, name: seat.full_name, school: org?.name })
})
