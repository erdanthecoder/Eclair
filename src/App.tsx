import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { WelcomeSplash } from './components/WelcomeSplash'
import { Onboarding, ONBOARD_KEY } from './components/Onboarding'
import { AboutYou } from './components/AboutYou'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './lib/auth'
import { Layout } from './components/Layout'
import AuthPage from './pages/Auth'
import MfaChallenge from './pages/MfaChallenge'
import Home from './pages/Home'
import { PublicLayout } from './components/PublicLayout'
import Landing from './pages/Landing'

const Discover = lazy(() => import('./pages/Discover'))
const Library = lazy(() => import('./pages/Library'))
const Settings = lazy(() => import('./pages/Settings'))
const ResourceView = lazy(() => import('./pages/ResourceView'))
const Editor = lazy(() => import('./pages/Editor'))
const ProfilePage = lazy(() => import('./pages/Profile'))
const Support = lazy(() => import('./pages/Support'))
const Owner = lazy(() => import('./pages/Owner'))
const Revise = lazy(() => import('./pages/Revise'))
const BookPage = lazy(() => import('./pages/Book'))
const About = lazy(() => import('./pages/About'))
const Notebook = lazy(() => import('./pages/Notebook'))
const NotePage = lazy(() => import('./pages/NotePage'))
const Privacy = lazy(() => import('./pages/Legal').then(m => ({ default: m.Privacy })))
const Terms = lazy(() => import('./pages/Legal').then(m => ({ default: m.Terms })))
const GoPlus = lazy(() => import('./pages/GoPlus'))
const OrgPage = lazy(() => import('./pages/Org'))

const Loading = () => <div className="center-screen"><div className="spinner" /></div>

export default function App() {
  const { session, profile, loading, needsMfa, error } = useAuth()
  // play the welcome animation only when someone signs in during this visit (not on every page load)
  const hadSession = useRef<boolean | null>(null)
  const [splash, setSplash] = useState(false)
  const [onboarded, setOnboarded] = useState(() => { try { return localStorage.getItem(ONBOARD_KEY) === '1' } catch { return false } })
  useEffect(() => {
    if (loading) return
    if (hadSession.current === false && session) setSplash(true)
    hadSession.current = !!session
  }, [loading, session])
  if (loading) return <Loading />
  if (splash && session && !needsMfa) return <WelcomeSplash name={profile?.display_name.split(' ')[0]} onDone={() => setSplash(false)} />
  if (!session) return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Landing />} />
          <Route path="about" element={<About />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
        </Route>
        <Route path="signin" element={<AuthPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
  if (needsMfa) return <MfaChallenge />
  if (!profile) return (
    <div className="center-screen"><div className="card" style={{ maxWidth: 420, textAlign: 'center' }}>
      {error ? <><h2>Can't open your account</h2><p className="muted">{error}</p></> : <div className="spinner" style={{ margin: 'auto' }} />}
    </div></div>
  )
  // everyone except the founder answers who they are and how old they are, once
  if (!profile.is_owner && !profile.about_done_at) return <AboutYou />
  if (!onboarded && !profile.curriculum) return <Onboarding onDone={() => setOnboarded(true)} />
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="discover" element={<Discover />} />
          <Route path="library" element={<Library />} />
          <Route path="settings" element={<Settings />} />
          <Route path="create" element={<Editor />} />
          <Route path="edit/:id" element={<Editor />} />
          <Route path="r/:id" element={<ResourceView />} />
          <Route path="u/:id" element={<ProfilePage />} />
          <Route path="book/:id" element={<BookPage />} />
          <Route path="revise" element={<Revise />} />
          <Route path="notes" element={<Notebook />} />
          <Route path="notes/:id" element={<NotePage />} />
          <Route path="support" element={<Support />} />
          <Route path="goplus" element={<GoPlus />} />
          <Route path="org" element={<OrgPage />} />
          <Route path="about" element={<About />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="terms" element={<Terms />} />
          <Route path="signin" element={<Navigate to="/" replace />} />
          <Route path="owner" element={profile.is_owner ? <Owner /> : <Navigate to="/" />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Route>
      </Routes>
    </Suspense>
  )
}
