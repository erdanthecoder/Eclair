import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Profile } from './types'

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
    else { setError(null); setProfile(data as Profile) }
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
      if (event === 'SIGNED_IN' || event === 'MFA_CHALLENGE_VERIFIED' || event === 'USER_UPDATED') {
        // defer to avoid deadlocking the auth client inside its own callback
        setTimeout(async () => { await recheckMfa(); await loadProfile() }, 0)
      }
    })
    return () => { alive = false; sub.subscription.unsubscribe() }
  }, [loadProfile, recheckMfa])

  return (
    <AuthCtx.Provider value={{ session, profile, loading, needsMfa, error, refreshProfile: loadProfile, recheckMfa }}>
      {children}
    </AuthCtx.Provider>
  )
}

export const useAuth = () => useContext(AuthCtx)
