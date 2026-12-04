import { useGame } from '../lib/gamectx'
import { levelOf, DAILY_GOAL } from '../lib/game'
import { useLayoutEffect, useRef, useState } from 'react'
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { Home, Compass, Library, ShieldCheck, Plus, Search, School } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { Brand } from './Logo'
import { AccountMenu } from './AccountMenu'
import { installSpotlight } from '../lib/spotlight'
import { useEffect } from 'react'
import { FocusWidget } from './FocusWidget'
import { CommandPalette } from './CommandPalette'

const ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/discover', label: 'Discover', icon: Compass },
  { to: '/create', create: true },
  { to: '/library', label: 'My Resources', short: 'Mine', icon: Library },
  { to: '/org', label: 'Organisation', short: 'School', icon: School },
] as const

export function Layout() {
  const { profile } = useAuth()
  const loc = useLocation()
  const dockRef = useRef<HTMLElement>(null)
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null)
  useEffect(() => installSpotlight(), [])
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
          {profile?.is_owner && <NavLink to="/owner" viewTransition className="icon-btn owner-link" title="Owner console" aria-label="Owner console"><ShieldCheck /></NavLink>}
          <LevelChip />
          <AccountMenu />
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
      </nav>
      <FocusWidget />
      <CommandPalette />
    </div>
  )
}

function LevelChip() {
  const { stats, ready } = useGame()
  if (!ready) return null
  const lv = levelOf(stats.xp)
  const goal = Math.min(1, stats.today / DAILY_GOAL)
  return (
    <Link to="/" viewTransition className="lvchip" title={`Level ${lv.level}: ${lv.toNext} XP to the next level. Today ${stats.today} of ${DAILY_GOAL} XP.`}>
      <b>{lv.level}</b>
      <span className="lvchip-bars"><i style={{ width: `${lv.progress * 100}%` }} /><i className="g" style={{ width: `${goal * 100}%` }} /></span>
      <span className="lvchip-xp">{stats.today} XP today</span>
    </Link>
  )
}
