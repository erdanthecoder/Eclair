// "Continue as …" — Google One Tap using the Google account already signed in to this browser.
// The ID token goes to Supabase (signInWithIdToken), so Supabase stays the single account system.
import { supabase } from './supabase'

type GIS = {
  accounts: { id: {
    initialize: (o: Record<string, unknown>) => void
    prompt: (cb?: (n: unknown) => void) => void
    cancel: () => void
  } }
}
declare global { interface Window { google?: GIS } }

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

function loadScript(): Promise<void> {
  if (window.google?.accounts?.id) return Promise.resolve()
  return new Promise((res, rej) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'
    s.async = true; s.defer = true
    s.onload = () => res(); s.onerror = () => rej(new Error('Google sign-in script failed to load'))
    document.head.appendChild(s)
  })
}

async function sha256Hex(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('')
}

let started = false
/** Shows Google's "Continue as …" prompt (once per page load) when the visitor is signed out. */
export async function startOneTap(onError?: (msg: string) => void) {
  if (!CLIENT_ID || started) return
  started = true
  try {
    await loadScript()
    const raw = crypto.randomUUID() + crypto.randomUUID()
    const hashed = await sha256Hex(raw)
    window.google!.accounts.id.initialize({
      client_id: CLIENT_ID,
      nonce: hashed,
      use_fedcm_for_prompt: true,   // browser-native account chooser where supported
      itp_support: true,
      cancel_on_tap_outside: true,
      context: 'signin',
      callback: async (resp: { credential?: string }) => {
        if (!resp.credential) return
        const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: resp.credential, nonce: raw })
        if (error) onError?.(error.message)
      },
    })
    window.google!.accounts.id.prompt()
  } catch (e) {
    started = false
    onError?.(e instanceof Error ? e.message : String(e))
  }
}

export function stopOneTap() { try { window.google?.accounts.id.cancel() } catch { /* not loaded */ } }
