import { startAuthentication, startRegistration, browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { supabase } from './supabase'

export const passkeysSupported = () => typeof window !== 'undefined' && browserSupportsWebAuthn()

async function call<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('passkey', { body: { ...body, origin: location.origin } })
  if (error) {
    let msg = error.message
    try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error } catch { /* keep */ }
    throw new Error(msg)
  }
  if ((data as { error?: string })?.error) throw new Error((data as { error: string }).error)
  return data as T
}

/** WebAuthn errors in plain English. Returns null when the person simply cancelled. */
function human(e: unknown): Error | null {
  const name = (e as { name?: string })?.name
  if (name === 'NotAllowedError' || name === 'AbortError') return null
  if (name === 'InvalidStateError') return new Error('This device already has a passkey for your account.')
  return e instanceof Error ? e : new Error('Something went wrong')
}

export async function addPasskey(name: string): Promise<boolean> {
  const { options, cid } = await call<{ options: Parameters<typeof startRegistration>[0]['optionsJSON']; cid: string }>({ action: 'register-options' })
  let response
  try { response = await startRegistration({ optionsJSON: options }) } catch (e) { const h = human(e); if (h) throw h; return false }
  await call({ action: 'register-verify', cid, response, name })
  return true
}

export async function signInWithPasskey(): Promise<boolean> {
  const { options, cid } = await call<{ options: Parameters<typeof startAuthentication>[0]['optionsJSON']; cid: string }>({ action: 'login-options' })
  let response
  try { response = await startAuthentication({ optionsJSON: options }) } catch (e) { const h = human(e); if (h) throw h; return false }
  const { token_hash } = await call<{ token_hash: string }>({ action: 'login-verify', cid, response })
  const { error } = await supabase.auth.verifyOtp({ token_hash, type: 'magiclink' })
  if (error) throw new Error(error.message)
  return true
}

/** Sign in with the code from a printed school ID card. */
export async function signInWithCard(code: string): Promise<{ name: string; school: string }> {
  const { data, error } = await supabase.functions.invoke('seat-signin', { body: { code } })
  if (error) {
    let msg = 'Could not reach Scientio. Check your internet.'
    try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error } catch { /* keep */ }
    throw new Error(msg)
  }
  const r = data as { token_hash: string; name: string; school: string }
  const { error: e2 } = await supabase.auth.verifyOtp({ token_hash: r.token_hash, type: 'magiclink' })
  if (e2) throw new Error(e2.message)
  return { name: r.name, school: r.school }
}

export function deviceName() {
  const ua = navigator.userAgent
  const os = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Mac/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'Chromebook' : 'This device'
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : ''
  return br ? `${os}, ${br}` : os
}
