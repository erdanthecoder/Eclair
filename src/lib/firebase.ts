// Firebase is used only for the "Continue with Google" popup (it manages the Google OAuth setup).
// The Google ID token it returns is handed to Supabase, which remains the single account system.
const cfg = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
}

export const firebaseReady = !!(cfg.apiKey && cfg.authDomain && cfg.projectId && cfg.appId)

/** Opens the Google popup via Firebase and returns a Google ID token (loaded lazily to keep the site fast). */
export async function googleIdTokenViaFirebase(): Promise<string> {
  const [{ initializeApp, getApps }, { getAuth, GoogleAuthProvider, signInWithPopup, signOut }] =
    await Promise.all([import('firebase/app'), import('firebase/auth')])
  const app = getApps()[0] ?? initializeApp(cfg as Required<typeof cfg>)
  const auth = getAuth(app)
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: 'select_account' })
  const result = await signInWithPopup(auth, provider)
  const token = GoogleAuthProvider.credentialFromResult(result)?.idToken
  await signOut(auth) // we don't keep a Firebase session; Supabase holds the real one
  if (!token) throw new Error('Google did not return a sign-in token. Please try again.')
  return token
}
