import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Brand } from './Logo'
import { startOneTap } from '../lib/onetap'

export function PublicLayout() {
  const [scrolled, setScrolled] = useState(false)
  const loc = useLocation()
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  useEffect(() => { window.scrollTo({ top: 0 }) }, [loc.pathname])
  useEffect(() => { const t = setTimeout(() => startOneTap(), 900); return () => clearTimeout(t) }, [])
  return (
    <div className="pub">
      <header className={`pub-nav ${scrolled ? 'scrolled' : ''}`}>
        <Link to="/" className="brand" viewTransition><Brand size={36} /></Link>
        <nav className="pub-links">
          <NavLink to="/" end viewTransition>Home</NavLink>
          <NavLink to="/about" viewTransition>About</NavLink>
        </nav>
        <div className="row" style={{ gap: 8 }}>
          <Link to="/signin" className="btn ghost pub-signin" viewTransition>Sign in</Link>
          <Link to="/signin?mode=signup" className="btn primary" viewTransition>Get started</Link>
        </div>
      </header>
      <main><Outlet /></main>
      <footer className="pub-foot">
        <div className="pub-foot-in">
          <div className="stack" style={{ gap: 8, maxWidth: 320 }}>
            <Link to="/" className="brand"><Brand size={32} /></Link>
            <span className="faint">Éclair, French for a flash of lightning: the moment it clicks. Made for students who want to understand, not just memorise.</span>
          </div>
          <div className="pub-foot-cols">
            <div><b>Éclair</b><Link to="/">Home</Link><Link to="/about">About</Link><Link to="/signin?mode=signup">Create account</Link></div>
            <div><b>For you</b><Link to="/about#students">Students</Link><Link to="/about#teachers">Teachers</Link><Link to="/about#faq">FAQ</Link></div>
            <div><b>Legal</b><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms of Use</Link></div>
          </div>
        </div>
        <div className="faint" style={{ textAlign: 'center', padding: '18px 0 6px' }}>© {new Date().getFullYear()} Éclair. Made with care for students everywhere</div>
      </footer>
    </div>
  )
}
