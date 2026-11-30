import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Compass, BadgeCheck, BookOpen } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { fetchResources } from '../lib/api'
import type { Book, Profile, Resource } from '../lib/types'
import { SUBJECTS, type Curriculum } from '../lib/types'
import { CurriculumPicker } from '../components/CurriculumPicker'
import { useAuth } from '../lib/auth'
import { ResourceCard } from '../components/ResourceCard'
import { SubjectCover } from '../components/Art'
import { Avatar } from '../components/Avatar'
import { NameBadges } from '../components/Badges'

export default function Discover() {
  const [q, setQ] = useState('')
  const [sp] = useSearchParams()
  const [subject, setSubject] = useState(sp.get('subject') ?? 'All')
  const { profile } = useAuth()
  const [curriculum, setCurriculum] = useState<Curriculum | null>((sp.get('system') as Curriculum) || null)
  const [verifiedOnly, setVerifiedOnly] = useState(false)
  const [sort, setSort] = useState<'new' | 'top'>('new')
  const [items, setItems] = useState<Resource[] | null>(null)
  const [creators, setCreators] = useState<Profile[]>([])
  const [books, setBooks] = useState<Book[]>([])

  useEffect(() => {
    const t = setTimeout(() => {
      fetchResources(b => {
        let x = b.eq('visibility', 'public').eq('status', 'approved')
        if (subject !== 'All') x = x.eq('subject', subject)
        if (curriculum) x = x.or(`curriculum.eq.${curriculum},curriculum.is.null`)
        const term = q.trim().replace(/[%,()]/g, ' ')
        if (term) x = x.or(`title.ilike.%${term}%,summary.ilike.%${term}%,subject.ilike.%${term}%`)
        x = sort === 'top' ? x.order('rating_avg', { ascending: false }).order('rating_count', { ascending: false }) : x.order('created_at', { ascending: false })
        return x.limit(60)
      }).then(r => {
        const list = verifiedOnly ? r.filter(i => i.author?.teacher_verified) : r
        // your own system first, then everything else (stable order otherwise)
        const mine = profile?.curriculum
        setItems(mine ? [...list.filter(i => i.curriculum === mine), ...list.filter(i => i.curriculum !== mine)] : list)
      }).catch(() => setItems([]))
    }, 220)
    return () => clearTimeout(t)
  }, [q, subject, verifiedOnly, sort, curriculum])

  useEffect(() => {
    supabase.from('edu_profiles').select('*').or('teacher_verified.eq.true,creator_verified.eq.true,is_owner.eq.true').limit(12)
      .then(({ data }) => setCreators((data ?? []) as Profile[]))
    supabase.from('edu_books').select('*').order('created_at', { ascending: false }).limit(24).then(({ data }) => setBooks((data ?? []) as Book[]))
  }, [])

  const shownBooks = books.filter(b => !curriculum || !b.curriculum || b.curriculum === curriculum)

  return (
    <>
      <div className="row between wrap">
        <div><div className="eyebrow">Learn from the best</div><h1>Discover <em>something new</em></h1>
          <p className="muted">Topics explained by teachers and top students — methods, formulas, word equations, slides and books.</p></div>
      </div>

      <div className="card stack" style={{ padding: 14 }}>
        <div className="row" style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: 12, color: 'var(--text-3)' }} />
          <input className="input" style={{ paddingLeft: 38 }} placeholder="Search photosynthesis, quadratic formula, WW2…" value={q} onChange={e => setQ(e.target.value)} />
        </div>
        <div className="row wrap between">
          <CurriculumPicker value={curriculum} onChange={setCurriculum} allLabel="All systems" />
        </div>
        <div className="row wrap between">
          <select className="input" style={{ width: 'auto' }} value={subject} onChange={e => setSubject(e.target.value)}>
            <option>All</option>{SUBJECTS.map(s => <option key={s}>{s}</option>)}
          </select>
          <div className="row wrap">
            <label className="row" style={{ fontWeight: 600, fontSize: '.88rem', cursor: 'pointer' }}>
              <span className="toggle"><input type="checkbox" checked={verifiedOnly} onChange={e => setVerifiedOnly(e.target.checked)} /><span /></span>
              <BadgeCheck size={16} color="var(--blue-check)" /> Teacher verified only
            </label>
            <div className="tabs">
              <button className={sort === 'new' ? 'on' : ''} onClick={() => setSort('new')}>Newest</button>
              <button className={sort === 'top' ? 'on' : ''} onClick={() => setSort('top')}>Top rated</button>
            </div>
          </div>
        </div>
      </div>

      {creators.length > 0 && <>
        <div className="section-title"><h2>Verified creators</h2></div>
        <div className="row" style={{ overflowX: 'auto', paddingBottom: 6, gap: 12 }}>
          {creators.map(c => (
            <Link key={c.id} to={`/u/${c.id}`} className="card hover" style={{ minWidth: 190, padding: 14, color: 'var(--text)', textAlign: 'center' }}>
              <div style={{ display: 'grid', placeItems: 'center' }}><Avatar url={c.avatar_url} name={c.display_name} size={54} /></div>
              <div className="row" style={{ justifyContent: 'center', gap: 4, marginTop: 8, fontWeight: 700 }}>{c.display_name}<NameBadges p={c} size={15} /></div>
              <div className="faint">{c.school || c.subjects.slice(0, 2).join(', ') || 'Educator'}</div>
            </Link>
          ))}
        </div>
      </>}

      {shownBooks.length > 0 && <>
        <div className="section-title"><h2><BookOpen size={20} style={{ verticalAlign: -3 }} /> Books & units</h2></div>
        <div className="grid cols-3">
          {shownBooks.slice(0, 8).map(b => (
            <Link key={b.id} to={`/book/${b.id}`} className="card hover rcard">
              <div className="rcard-cover"><SubjectCover subject={b.subject} image={b.cover_url} height={100} /></div>
              <div className="kind" style={{ background: 'color-mix(in srgb, var(--teal) 14%, transparent)', color: 'var(--teal)' }}><BookOpen /></div>
              <h3>{b.title}</h3>
              <div className="faint">{b.subject}{b.book_author ? ` · ${b.book_author}` : ''}</div>
              {b.description && <div className="sum">{b.description}</div>}
            </Link>
          ))}
        </div>
      </>}

      <div className="section-title"><h2>Resources</h2></div>
      {items === null ? <div className="grid cols-3">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="skeleton" style={{ height: 170 }} />)}</div>
        : items.length === 0 ? <div className="empty"><Compass /><div>Nothing here yet. Be the first to publish a resource on this topic.</div></div>
        : <div className="grid cols-3">{items.map(r => <ResourceCard key={r.id} r={r} />)}</div>}
    </>
  )
}
