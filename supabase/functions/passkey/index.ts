// Passkeys: register one in Settings, then sign in with Face ID, fingerprint or a security key.
import { createClient } from 'npm:@supabase/supabase-js@2'
import {
  generateRegistrationOptions, verifyRegistrationResponse,
  generateAuthenticationOptions, verifyAuthenticationResponse,
} from 'npm:@simplewebauthn/server@13'
import { isoBase64URL } from 'npm:@simplewebauthn/server@13/helpers'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

// sites allowed to use passkeys, and the passkey "home" (RP ID) for each
const ORIGINS: Record<string, string> = {
  'https://scientio.web.app': 'scientio.web.app',
  'https://scientio.firebaseapp.com': 'scientio.firebaseapp.com',
  'https://tedqiqat.web.app': 'tedqiqat.web.app',
  'https://tedqiqat.firebaseapp.com': 'tedqiqat.firebaseapp.com',
  'https://edu-resource-seven.vercel.app': 'edu-resource-seven.vercel.app',
  'https://erdanthecoder.github.io': 'erdanthecoder.github.io',
  'http://localhost:4173': 'localhost',
  'http://localhost:5173': 'localhost',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })
  let body: Record<string, any> = {}
  try { body = await req.json() } catch { /* empty */ }
  const origin = String(body.origin ?? req.headers.get('origin') ?? '')
  const rpID = ORIGINS[origin]
  if (!rpID) return json({ error: 'Passkeys do not work on this website address.' }, 400)

  const me = async () => {
    const jwt = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '')
    const { data } = await admin.auth.getUser(jwt)
    return data.user
  }
  const takeChallenge = async (id: string, kind: string) => {
    const { data } = await admin.from('edu_webauthn_challenges').delete().eq('id', id).eq('kind', kind).select().maybeSingle()
    if (!data || Date.now() - new Date(data.created_at).getTime() > 5 * 60_000) return null
    return data
  }
  // tidy old challenges now and then
  if (Math.random() < 0.1) await admin.from('edu_webauthn_challenges').delete().lt('created_at', new Date(Date.now() - 10 * 60_000).toISOString())

  try {
    switch (body.action) {
      case 'register-options': {
        const user = await me()
        if (!user) return json({ error: 'Sign in first.' }, 401)
        const { data: mine } = await admin.from('edu_passkeys').select('credential_id, transports').eq('user_id', user.id).eq('rp_id', rpID)
        const { data: prof } = await admin.from('edu_profiles').select('display_name').eq('id', user.id).maybeSingle()
        const options = await generateRegistrationOptions({
          rpName: 'Tədqiqat', rpID,
          userName: user.email?.endsWith('.invalid') ? (prof?.display_name ?? 'Student') : (user.email ?? 'Student'),
          userDisplayName: prof?.display_name ?? '',
          userID: new TextEncoder().encode(user.id),
          attestationType: 'none',
          excludeCredentials: (mine ?? []).map(c => ({ id: c.credential_id, transports: c.transports ?? undefined })),
          authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
        })
        const { data: ch } = await admin.from('edu_webauthn_challenges').insert({ challenge: options.challenge, user_id: user.id, kind: 'register' }).select('id').single()
        return json({ options, cid: ch!.id })
      }
      case 'register-verify': {
        const user = await me()
        if (!user) return json({ error: 'Sign in first.' }, 401)
        const ch = await takeChallenge(String(body.cid), 'register')
        if (!ch || ch.user_id !== user.id) return json({ error: 'That took too long. Try again.' }, 400)
        const v = await verifyRegistrationResponse({ response: body.response, expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: false })
        if (!v.verified || !v.registrationInfo) return json({ error: 'Your device did not confirm the passkey.' }, 400)
        const c = v.registrationInfo.credential
        const { error } = await admin.from('edu_passkeys').insert({
          user_id: user.id, credential_id: c.id, public_key: isoBase64URL.fromBuffer(c.publicKey), counter: c.counter,
          transports: c.transports ?? null, rp_id: rpID, name: String(body.name || 'Passkey').slice(0, 40),
        })
        if (error) return json({ error: 'This passkey is already saved.' }, 400)
        return json({ ok: true })
      }
      case 'login-options': {
        const options = await generateAuthenticationOptions({ rpID, userVerification: 'preferred' })
        const { data: ch } = await admin.from('edu_webauthn_challenges').insert({ challenge: options.challenge, kind: 'login' }).select('id').single()
        return json({ options, cid: ch!.id })
      }
      case 'login-verify': {
        const ch = await takeChallenge(String(body.cid), 'login')
        if (!ch) return json({ error: 'That took too long. Try again.' }, 400)
        const credId = String(body.response?.id ?? '')
        const { data: pk } = await admin.from('edu_passkeys').select('*').eq('credential_id', credId).maybeSingle()
        if (!pk || pk.rp_id !== rpID) return json({ error: 'This passkey is not saved on any Tədqiqat account. Sign in another way, then add it in Settings.' }, 404)
        const v = await verifyAuthenticationResponse({
          response: body.response, expectedChallenge: ch.challenge, expectedOrigin: origin, expectedRPID: rpID, requireUserVerification: false,
          credential: { id: pk.credential_id, publicKey: isoBase64URL.toBuffer(pk.public_key), counter: Number(pk.counter), transports: pk.transports ?? undefined },
        })
        if (!v.verified) return json({ error: 'Your device did not confirm it was you.' }, 400)
        await admin.from('edu_passkeys').update({ counter: v.authenticationInfo.newCounter, last_used_at: new Date().toISOString() }).eq('id', pk.id)
        const { data: u } = await admin.auth.admin.getUserById(pk.user_id)
        if (!u?.user?.email) return json({ error: 'That account no longer exists.' }, 404)
        const { data: link, error } = await admin.auth.admin.generateLink({ type: 'magiclink', email: u.user.email })
        if (error || !link?.properties?.hashed_token) return json({ error: 'Could not sign you in. Try again.' }, 500)
        return json({ token_hash: link.properties.hashed_token })
      }
    }
    return json({ error: 'Unknown action' }, 400)
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : 'Something went wrong' }, 400)
  }
})
