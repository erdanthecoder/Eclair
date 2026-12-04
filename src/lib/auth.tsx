import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Profile } from './types'
import { stopOneTap } from './onetap'

type Ctx = {
  session: Session | null
  profile: Profile | null
  loading: boolean
  needsMfa: boolean
  error: string | null
  refreshProfile: () => Promise<void>
  recheckMfa: () => Promise<void>
}
const AuthCtx = createContext<Ctx>(null as unknown as Ctx)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [needsMfa, setNeedsMfa] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const recheckMfa = useCallback(async () => {
    const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
    setNeedsMfa(!!data && data.nextLevel === 'aal2' && data.currentLevel !== 'aal2')
  }, [])

  const loadProfile = useCallback(async () => {
    const { data, error } = await supabase.rpc('edu_ensure_profile')
    if (error) { setError(error.message); setProfile(null) }
    else {
      setError(null); setProfile(data as Profile)
      // remembered on this device so the sign-in page can greet you by name next time
      try {
        const p = data as Profile
        const { data: u } = await supabase.auth.getUser()
        const method = u.user?.app_metadata?.provider === 'google' || u.user?.identities?.some(i => i.provider === 'google') ? 'google' : 'email'
        localStorage.setItem('scientio-last', JSON.stringify({ name: p.display_name, email: u.user?.email ?? '', avatar: p.avatar_url, method }))
      } catch { /* private mode */ }
    }
  }, [])

  useEffect(() => {
    let alive = true
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return
      setSession(data.session)
      if (data.session) { await recheckMfa(); await loadProfile() }
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s)
      if (!s) { setProfile(null); setNeedsMfa(false); return }
      stopOneTap()
      if (event === 'SIGNED_IN' || event === 'MFA_CHALLENGE_VERIFIED' || event === 'USER_UPDATED') {
        // defer to avoid deadlocking the auth client inside its own callback
        setTimeout(async () => { await recheckMfa(); await loadProfile() }, 0)
      }
    })
    let last = 0
    const onFocus = () => {
      if (document.visibilityState !== 'visible' || Date.now() - last < 20000) return
      last = Date.now()
      supabase.auth.getSession().then(({ data }) => { if (data.session) loadProfile() })
    }
    document.addEventListener('visibilitychange', onFocus); window.addEventListener('focus', onFocus)
    return () => { alive = false; sub.subscription.unsubscribe(); document.removeEventListener('visibilitychange', onFocus); window.removeEventListener('focus', onFocus) }
  }, [loadProfile, recheckMfa])

  return (
    <AuthCtx.Provider value={{ session, profile, loading, needsMfa, error, refreshProfile: loadProfile, recheckMfa }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
