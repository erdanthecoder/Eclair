import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Notebook from './Notebook'
import { Plus, Library as LibIcon, BookOpen, BookMarked } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { fetchResources, RES_SELECT } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Book, Resource } from '../lib/types'
import { SUBJECTS, type Curriculum } from '../lib/types'
import { CurriculumPicker } from '../components/CurriculumPicker'
import { ResourceCard } from '../components/ResourceCard'
import { SubjectCover } from '../components/Art'
import { useToast } from '../components/Toast'

export default function Library() {
  const { profile } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [sp, setSp] = useSearchParams()
  const tab = (['res', 'books', 'saved', 'notes'].includes(sp.get('tab') ?? '') ? sp.get('tab') : 'res') as 'res' | 'books' | 'saved' | 'notes'
  const setTab = (t: string) => setSp(t === 'res' ? {} : { tab: t })
  const [filter, setFilter] = useState<'all' | 'private' | 'pending' | 'approved' | 'rejected'>('all')
  const [items, setItems] = useState<Resource[] | null>(null)
  const [saved, setSaved] = useState<Resource[]>([])
  const [books, setBooks] = useState<Book[]>([])
  const [showNew, setShowNew] = useState(false)
  const [nb, setNb] = useState({ title: '', book_author: '', subject: 'Mathematics', level: '', description: '', curriculum: null as Curriculum | null })

  useEffect(() => {
    if (!profile) return
    fetchResources(q => q.eq('author_id', profile.id).order('updated_at', { ascending: false })).then(setItems)
    supabase.from('edu_books').select('*').eq('author_id', profile.id).order('created_at', { ascending: false }).then(({ data }) => setBooks((data ?? []) as Book[]))
    supabase.from('edu_saves').select(`resource:edu_resources(${RES_SELECT})`).eq('user_id', profile.id)
      .then(({ data }) => setSaved(((data ?? []) as unknown as { resource: Resource | null }[]).map(x => x.resource).filter(Boolean) as Resource[]))
  }, [profile])

  async function createBook(e: FormEvent) {
    e.preventDefault(); if (!profile) return
    const { data, error } = await supabase.from('edu_books').insert({ ...nb, curriculum: nb.curriculum ?? profile.curriculum, author_id: profile.id }).select('id').single()
    if (error) return toast(errMsg(error), 'error')
    toast('Book created — now add units'); nav(`/book/${data.id}`)
  }

  const shown = (items ?? []).filter(r => filter === 'all' ? true : filter === 'private' ? r.visibility === 'private' : r.visibility === 'public' && r.status === filter)

  return (
    <>
      <div className="row between wrap">
        <div><div className="eyebrow">Everything you made</div><h1>My <em>resources</em></h1><p className="muted">Everything you've made — private revision, published guides, books and units.</p></div>
        <Link to="/create" className="btn primary"><Plus /> New resource</Link>
      </div>
      <div className="tabs" style={{ marginBottom: 18 }}>
        <button className={tab === 'res' ? 'on' : ''} onClick={() => setTab('res')}>Resources ({items?.length ?? 0})</button>
        <button className={tab === 'books' ? 'on' : ''} onClick={() => setTab('books')}>Books & units ({books.length})</button>
        <button className={tab === 'saved' ? 'on' : ''} onClick={() => setTab('saved')}>Saved ({saved.length})</button>
        <button className={tab === 'notes' ? 'on' : ''} onClick={() => setTab('notes')}>Notes</button>
      </div>

      {tab === 'res' && <>
        <div className="row wrap" style={{ marginBottom: 14, gap: 6 }}>
          {(['all', 'private', 'pending', 'approved', 'rejected'] as const).map(f => (
            <button key={f} className={`chip ${filter === f ? 'primary' : ''}`} style={{ cursor: 'pointer' }} onClick={() => setFilter(f)}>
              {{ all: 'All', private: 'Private', pending: 'In review', approved: 'Published', rejected: 'Needs changes' }[f]}
            </button>
          ))}
        </div>
        {items === null ? <div className="spinner" /> : shown.length === 0
          ? <div className="empty"><LibIcon /><div>Nothing here yet.</div></div>
          : <div className="grid cols-3">{shown.map(r => <ResourceCard key={r.id} r={r} showStatus />)}</div>}
      </>}

      {tab === 'books' && <>
        {!showNew ? <button className="btn" style={{ marginBottom: 14 }} onClick={() => setShowNew(true)}><Plus /> Add a book</button> : (
          <form className="card stack" style={{ marginBottom: 16, maxWidth: 640 }} onSubmit={createBook}>
            <h3>New book</h3>
            <label className="field">Title<input className="input" required minLength={2} maxLength={160} value={nb.title} onChange={e => setNb({ ...nb, title: e.target.value })} /></label>
            <div className="grid cols-2" style={{ gap: 10 }}>
              <label className="field">Book author<input className="input" maxLength={120} value={nb.book_author} onChange={e => setNb({ ...nb, book_author: e.target.value })} /></label>
              <label className="field">Subject<select className="input" value={nb.subject} onChange={e => setNb({ ...nb, subject: e.target.value })}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select></label>
            </div>
            <div className="field">Education system<CurriculumPicker value={nb.curriculum ?? profile?.curriculum ?? null} onChange={c => setNb({ ...nb, curriculum: c })} allLabel="Any" /></div>
            <label className="field">Description<textarea className="input" rows={2} maxLength={2000} value={nb.description} onChange={e => setNb({ ...nb, description: e.target.value })} /></label>
            <div className="row"><button className="btn primary">Create book</button><button type="button" className="btn ghost" onClick={() => setShowNew(false)}>Cancel</button></div>
          </form>
        )}
        {books.length === 0 ? <div className="empty"><BookOpen /><div>List one book, then attach many resources to each unit.</div></div> :
          <div className="grid cols-3">{books.map(b => (
            <Link key={b.id} to={`/book/${b.id}`} className="card hover rcard"><div className="rcard-cover"><SubjectCover subject={b.subject} image={b.cover_url} height={100} /></div><div className="kind"><BookOpen /></div><h3>{b.title}</h3><div className="faint">{b.subject}</div>{b.description && <div className="sum">{b.description}</div>}</Link>
          ))}</div>}
      </>}

      {tab === 'notes' && <Notebook embedded />}
      {tab === 'saved' && (saved.length === 0 ? <div className="empty"><BookMarked /><div>Save resources from Discover to find them here.</div></div>
        : <div className="grid cols-3">{saved.map(r => <ResourceCard key={r.id} r={r} />)}</div>)}
    </>
  )
}
