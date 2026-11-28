import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { Home, Compass, Library, Settings, LifeBuoy, ShieldCheck, Plus } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Brand } from './Logo'
import { Avatar } from './Avatar'
import { NameBadges } from './Badges'

function GoPlusIcon({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <defs>
        <linearGradient id="gp-i" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#ffe29a" /><stop offset="1" stopColor="#ff9d3d" /></linearGradient>
      </defs>
      <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2Z" fill="url(#gp-i)" />
      <path d="M19 15.5v5M16.5 18h5" stroke="url(#gp-i)" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

const LEFT = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass },
]
const RIGHT = [
  { to: '/library', label: 'My Resources', short: 'Mine', icon: Library },
  { to: '/settings', label: 'Settings', short: 'Settings', icon: Settings },
]

export function Layout() {
  const { profile } = useAuth()
  const loc = useLocation()
  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-glow" aria-hidden />
        <Link to="/" className="brand"><Brand /></Link>
        <div className="row topbar-actions">
          {profile?.go_plus && <Link to="/goplus" className="goplus-pill"><GoPlusIcon size={15} /> Go+</Link>}
          {profile?.is_owner && <NavLink to="/owner" className="icon-btn" title="Owner console" aria-label="Owner console"><ShieldCheck /></NavLink>}
          <NavLink to="/support" className="icon-btn" title="RevisEdu Support" aria-label="RevisEdu Support"><LifeBuoy /></NavLink>
          {profile && (
            <Link to={`/u/${profile.id}`} className="me-chip" title="Your profile">
              <Avatar url={profile.avatar_url} name={profile.display_name} size={32} />
              <span className="me-name">{profile.display_name.split(' ')[0]}</span>
              <NameBadges p={profile} size={14} />
            </Link>
          )}
        </div>
      </header>

      <main className="main page-in" key={loc.pathname}>
        <Outlet />
      </main>

      <nav className="dock" aria-label="Main">
        {LEFT.map(t => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `dock-item ${isActive ? 'active' : ''}`}>
            <t.icon /><span>{t.label}</span>
          </NavLink>
        ))}
        <NavLink to="/create" className={({ isActive }) => `dock-create ${isActive ? 'active' : ''}`} aria-label="Create resource" title="Create resource">
          <Plus />
        </NavLink>
        {RIGHT.map(t => (
          <NavLink key={t.to} to={t.to} className={({ isActive }) => `dock-item ${isActive ? 'active' : ''}`}>
            <t.icon /><span className="l-long">{t.label}</span>{t.short && <span className="l-short">{t.short}</span>}
          </NavLink>
        ))}
        <NavLink to="/goplus" className={({ isActive }) => `dock-item dock-goplus ${isActive ? 'active' : ''}`}>
          <GoPlusIcon /><span>Go+</span>
        </NavLink>
      </nav>
    </div>
  )
}
