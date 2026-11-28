import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { Home, Compass, Library, Settings, LifeBuoy, ShieldCheck, Plus, Search } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Brand } from './Logo'
import { Avatar } from './Avatar'
import { NameBadges } from './Badges'
import { ModePicker } from './ModePicker'
import { FocusWidget } from './FocusWidget'
import { CommandPalette } from './CommandPalette'

function GoPlusIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs><linearGradient id="gp-i" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffd36e" /><stop offset="1" stopColor="#ff7a3d" /></linearGradient></defs>
      <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2Z" fill="url(#gp-i)" />
      <path d="M19 15.5v5M16.5 18h5" stroke="url(#gp-i)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

const ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/create', create: true },
  { to: '/library', label: 'My Resources', short: 'Mine', icon: Library },
  { to: '/settings', label: 'Settings', short: 'Settings', icon: Settings },
] as const

export function Layout() {
  const { profile } = useAuth()
  const loc = useLocation()
  const dockRef = useRef<HTMLElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

  // sliding highlight that follows the active dock item
  useLayoutEffect(() => {
    const measure = () => {
      const el = dockRef.current?.querySelector<HTMLElement>('.dock-item.active')
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null)
    }
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [loc.pathname])

  return (
    <div className="app">
      <header className="topbar">
        <Link to="/" className="brand" viewTransition><Brand /></Link>
        <button className="search-trigger" onClick={() => window.dispatchEvent(new Event('revisedu-cmdk'))} aria-label="Search">
          <Search /><span className="st-text">Search or jump to…</span><span className="kbd">{isMac ? '⌘' : 'Ctrl'} K</span>
        </button>
        <div className="row topbar-actions">
          {profile?.go_plus && <Link to="/goplus" className="goplus-pill" viewTransition><GoPlusIcon size={15} /> Go+</Link>}
          <span className="keep"><ModePicker /></span>
          {profile?.is_owner && <NavLink to="/owner" viewTransition className="icon-btn" title="Owner console" aria-label="Owner console"><ShieldCheck /></NavLink>}
          <NavLink to="/support" viewTransition className="icon-btn support-link" title="RevisEdu Support" aria-label="RevisEdu Support"><LifeBuoy /></NavLink>
          {profile && (
            <Link to={`/u/${profile.id}`} viewTransition className="me-chip" title="Your profile">
              <Avatar url={profile.avatar_url} name={profile.display_name} size={32} />
              <span className="me-name">{profile.display_name.split(' ')[0]}</span>
              <NameBadges p={profile} size={14} />
            </Link>
          )}
        </div>
      </header>

      <main className="main">
        <Outlet />
      </main>

      <nav className="dock" aria-label="Main" ref={dockRef}>
        {pill && <span className="dock-pill" style={{ left: pill.left, width: pill.width }} />}
        {ITEMS.map(t => 'create' in t ? (
          <NavLink key={t.to} to={t.to} viewTransition className="dock-create" aria-label="Create resource" title="Create resource"><Plus /></NavLink>
        ) : (
          <NavLink key={t.to} to={t.to} end={'end' in t} viewTransition className={({ isActive }) => `dock-item ${isActive ? 'active' : ''}`}>
            <t.icon /><span className={'short' in t ? 'l-long' : ''}>{t.label}</span>{'short' in t && <span className="l-short">{t.short}</span>}
          </NavLink>
        ))}
        <NavLink to="/goplus" viewTransition className={({ isActive }) => `dock-item dock-goplus ${isActive ? 'active' : ''}`}>
          <GoPlusIcon /><span>Go+</span>
        </NavLink>
      </nav>
      <FocusWidget />
      <CommandPalette />
    </div>
  )
}
