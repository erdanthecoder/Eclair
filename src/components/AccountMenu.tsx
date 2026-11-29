import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Settings, LifeBuoy, ShieldCheck, LogOut, User, Zap, Timer, Info } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useFocus } from '../lib/focus'
import { getMode, setMode, type Mode } from '../lib/modes'
import { Avatar } from './Avatar'
import { BadgePills, NameBadges } from './Badges'
import { ModeSwatches } from './ModePicker'

export function AccountMenu() {
  const { profile } = useAuth()
  const focus = useFocus()
  const [open, setOpen] = useState(false)
  const [mode, setM] = useState<Mode>(getMode)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const down = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', down); document.addEventListener('keydown', key)
    return () => { document.removeEventListener('mousedown', down); document.removeEventListener('keydown', key) }
  }, [open])

  if (!profile) return null
  const close = () => setOpen(false)
  return (
    <div ref={ref} style={{ position: 'relative' }} className="keep">
      <button className={`me-chip ${open ? 'on' : ''}`} onClick={() => setOpen(o => !o)} aria-haspopup="menu" aria-expanded={open}>
        <Avatar url={profile.avatar_url} name={profile.display_name} size={32} />
        <span className="me-name">{profile.display_name.split(' ')[0]}</span>
        <NameBadges p={profile} size={14} />
        {profile.go_plus && <span className="me-goplus">Go+</span>}
      </button>
      {open && (
        <div className="popover account-menu" role="menu">
          <div className="am-head">
            <Avatar url={profile.avatar_url} name={profile.display_name} size={48} />
            <div style={{ minWidth: 0 }}>
              <div className="row" style={{ gap: 4, fontWeight: 750 }}>{profile.display_name}<NameBadges p={profile} size={15} /></div>
              <div className="faint">{profile.username ? `@${profile.username}` : 'No username yet'}</div>
            </div>
          </div>
          {(profile.is_owner || profile.teacher_verified || profile.creator_verified || profile.go_plus) && <div style={{ padding: '0 4px 6px' }}><BadgePills p={profile} /></div>}
          <div className="am-list">
            <Link to={`/u/${profile.id}`} viewTransition onClick={close} role="menuitem"><User /> My profile</Link>
            <Link to="/settings" viewTransition onClick={close} role="menuitem"><Settings /> Settings</Link>
            <Link to="/goplus" viewTransition onClick={close} role="menuitem"><Zap /> {profile.go_plus ? 'Go+ (active)' : 'Get Go+'}</Link>
            {profile.is_owner && <Link to="/owner" viewTransition onClick={close} role="menuitem"><ShieldCheck /> Owner console</Link>}
            <Link to="/support" viewTransition onClick={close} role="menuitem"><LifeBuoy /> Support</Link>
            <Link to="/about" viewTransition onClick={close} role="menuitem"><Info /> About Scientio</Link>
            <button role="menuitem" onClick={() => { if (focus.on) focus.stop(); else focus.start(25); close() }}><Timer /> {focus.on ? 'Stop Focus mode' : 'Focus mode · 25 min'}</button>
          </div>
          <div className="eyebrow" style={{ padding: '8px 6px 6px' }}>Look</div>
          <ModeSwatches value={mode} onPick={m => { setM(m); setMode(m) }} />
          <div className="am-list" style={{ marginTop: 8 }}>
            <button role="menuitem" className="danger" onClick={() => supabase.auth.signOut()}><LogOut /> Sign out</button>
          </div>
        </div>
      )}
    </div>
  )
}
