import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Pencil, School, Star, Layers } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { fetchResources } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Profile, Resource } from '../lib/types'
import { Avatar } from '../components/Avatar'
import { BadgePills, NameBadges } from '../components/Badges'
import { ResourceCard } from '../components/ResourceCard'

export default function ProfilePage() {
  const { id } = useParams()
  const { profile: me } = useAuth()
  const [p, setP] = useState<Profile | null | undefined>(undefined)
  const [res, setRes] = useState<Resource[]>([])
  const [stats, setStats] = useState<{ resources: number; ratings: number; avg: number } | null>(null)

  useEffect(() => {
    if (!id) return
    supabase.from('edu_profiles').select('*').eq('id', id).maybeSingle().then(({ data }) => setP(data as Profile | null))
    fetchResources(q => q.eq('author_id', id).eq('visibility', 'public').eq('status', 'approved').order('created_at', { ascending: false })).then(setRes)
    supabase.rpc('edu_creator_stats', { uid: id }).then(({ data }) => setStats(data))
  }, [id])

  if (p === undefined) return <div className="center-screen"><div className="spinner" /></div>
  if (p === null) return <div className="empty"><h2>Profile not found</h2></div>

  return (
    <>
      <div className="banner" style={p.banner_url ? { backgroundImage: `url("${encodeURI(p.banner_url)}")` } : undefined} />
      <div className="profile-head">
        <Avatar url={p.avatar_url} name={p.display_name} size={112} />
        <div className="info">
          <h1 className="row" style={{ gap: 6, margin: 0 }}>{p.display_name}<NameBadges p={p} size={22} /></h1>
          <div className="faint">{p.username ? `@${p.username}` : ''} · Joined {new Date(p.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</div>
        </div>
        {me?.id === p.id && <Link to="/settings" className="btn"><Pencil /> Edit profile</Link>}
      </div>
      <div className="grid cols-2" style={{ marginTop: 20 }}>
        <div className="card stack">
          <BadgePills p={p} />
          {p.bio ? <p style={{ margin: 0 }}>{p.bio}</p> : <p className="faint" style={{ margin: 0 }}>No bio yet.</p>}
          {p.school && <div className="row muted"><School size={16} /> {p.school}</div>}
          {p.subjects.length > 0 && <div className="row wrap" style={{ gap: 6 }}>{p.subjects.map(s => <span key={s} className="chip primary">{s}</span>)}</div>}
        </div>
        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', textAlign: 'center', alignItems: 'center' }}>
          <div><div style={{ fontSize: '1.7rem', fontWeight: 800 }}>{stats?.resources ?? '—'}</div><div className="faint"><Layers size={13} /> Published</div></div>
          <div><div style={{ fontSize: '1.7rem', fontWeight: 800 }}>{stats?.ratings ?? '—'}</div><div className="faint">Reviews</div></div>
          <div><div style={{ fontSize: '1.7rem', fontWeight: 800 }}>{stats ? Number(stats.avg).toFixed(1) : '—'}</div><div className="faint"><Star size={13} /> Average</div></div>
        </div>
      </div>
      <div className="section-title"><h2>Resources</h2></div>
      {res.length === 0 ? <div className="empty">No published resources yet.</div> : <div className="grid cols-3">{res.map(r => <ResourceCard key={r.id} r={r} />)}</div>}
    </>
  )
}
