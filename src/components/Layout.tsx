import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { Home, Compass, Library, Settings, LifeBuoy, ShieldCheck, Plus } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Brand } from './Logo'
import { Avatar } from './Avatar'
import { NameBadges } from './Badges'

const TABS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/library', label: 'My Resources', icon: Library },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function Layout() {
  const { profile } = useAuth()
  const loc = useLocation()
  return (
    <div className="shell">
      <aside className="sidebar">
        <Link to="/" className="brand"><Brand /></Link>
        {TABS.map(t => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <t.icon /> {t.label}
          </NavLink>
        ))}
        <Link to="/create" className="btn primary" style={{ margin: '14px 4px' }}><Plus /> Create resource</Link>
        <div className="spacer" />
        {profile?.is_owner && (
          <NavLink to="/owner" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><ShieldCheck /> Owner console</NavLink>
        )}
        <NavLink to="/support" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}><LifeBuoy /> EduResource Support</NavLink>
        {profile && (
          <Link to={`/u/${profile.id}`} className="me" style={{ marginTop: 8 }}>
            <Avatar url={profile.avatar_url} name={profile.display_name} size={36} />
            <div style={{ minWidth: 0 }}>
              <div className="name"><span className="t">{profile.display_name}</span><NameBadges p={profile} size={14} /></div>
              <div className="sub">{profile.username ? `@${profile.username}` : 'Set a username'}{profile.go_plus ? ' · Go+' : ''}</div>
            </div>
          </Link>
        )}
      </aside>
      <div>
        <header className="mobile-top">
          <Link to="/" className="brand"><Brand /></Link>
          <div className="row" style={{ gap: 4 }}>
            {profile?.is_owner && <Link to="/owner" className="btn ghost sm" aria-label="Owner console"><ShieldCheck /></Link>}
            <Link to="/support" className="btn ghost sm" aria-label="Support"><LifeBuoy /></Link>
            <Link to="/create" className="btn primary sm" aria-label="Create"><Plus /></Link>
          </div>
        </header>
        <main className="main page-in" key={loc.pathname}>
          <Outlet />
        </main>
      </div>
      <nav className="tabbar">
        {TABS.map(t => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'active' : '')}>
            <t.icon /> {t.label === 'My Resources' ? 'Mine' : t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
