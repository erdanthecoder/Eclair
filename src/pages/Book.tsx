import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BookOpen, Plus, Trash2, Upload, Download, ArrowUp, ArrowDown } from 'lucide-react'
import { supabase, errMsg, safeName } from '../lib/supabase'
import { fetchResources } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Book, Profile, Resource, Unit } from '../lib/types'
import { ResourceCard } from '../components/ResourceCard'
import { Avatar } from '../components/Avatar'
import { NameBadges } from '../components/Badges'
import { useToast } from '../components/Toast'
import { SubjectCover } from '../components/Art'
import { CurriculumChip } from '../components/CurriculumPicker'
import { publicUrl } from '../lib/supabase'
import { ImagePlus } from 'lucide-react'

export default function BookPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const toast = useToast()
  const { profile } = useAuth()
  const [book, setBook] = useState<(Book & { author: Profile }) | null | undefined>(undefined)
  const [units, setUnits] = useState<Unit[]>([])
  const [res, setRes] = useState<Resource[]>([])
  const [newUnit, setNewUnit] = useState('')

  async function load() {
    const { data } = await supabase.from('edu_books').select('*, author:edu_profiles(*)').eq('id', id!).maybeSingle()
    setBook(data as never)
    const { data: u } = await supabase.from('edu_units').select('*').eq('book_id', id!).order('position')
    setUnits((u ?? []) as Unit[])
    setRes(await fetchResources(q => q.eq('book_id', id!).order('created_at')))
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load() }, [id])

  if (book === undefined) return <div className="center-screen"><div className="spinner" /></div>
  if (book === null) return <div className="empty"><BookOpen /><h2>Book not found</h2></div>
  const mine = book.author_id === profile?.id

  async function addUnit() {
    if (!newUnit.trim()) return
    const { error } = await supabase.from('edu_units').insert({ book_id: book!.id, title: newUnit.trim(), position: units.length })
    if (error) return toast(errMsg(error), 'error')
    setNewUnit(''); load()
  }
  async function move(i: number, d: -1 | 1) {
    const a = units[i], b = units[i + d]; if (!a || !b) return
    await supabase.from('edu_units').update({ position: b.position }).eq('id', a.id)
    await supabase.from('edu_units').update({ position: a.position }).eq('id', b.id)
    load()
  }
  async function delUnit(u: Unit) {
    if (!confirm(`Delete unit "${u.title}"? Resources stay, just unlinked.`)) return
    await supabase.from('edu_units').delete().eq('id', u.id); load()
  }
  async function uploadBook(f: File | undefined) {
    if (!f || !profile) return
    const path = `${profile.id}/books/${crypto.randomUUID()}-${safeName(f.name)}`
    const { error } = await supabase.storage.from('edu-files').upload(path, f, { contentType: f.type })
    if (error) return toast(errMsg(error), 'error')
    await supabase.from('edu_books').update({ file_path: path }).eq('id', book!.id)
    toast('Book file uploaded'); load()
  }
  async function uploadCover(f: File | undefined) {
    if (!f || !profile) return
    if (!f.type.startsWith('image/')) return toast('Please choose an image', 'error')
    const path = `${profile.id}/covers/${crypto.randomUUID()}-${safeName(f.name)}`
    const { error } = await supabase.storage.from('edu-images').upload(path, f, { contentType: f.type })
    if (error) return toast(errMsg(error), 'error')
    const { error: e2 } = await supabase.from('edu_books').update({ cover_url: publicUrl('edu-images', path) }).eq('id', book!.id)
    if (e2) return toast(errMsg(e2), 'error')
    toast('Cover updated'); load()
  }
  async function openBook() {
    const { data, error } = await supabase.storage.from('edu-files').createSignedUrl(book!.file_path!, 120)
    if (error) return toast(errMsg(error), 'error')
    window.open(data.signedUrl, '_blank', 'noopener')
  }
  async function delBook() {
    if (!confirm('Delete this book and its units?')) return
    await supabase.from('edu_books').delete().eq('id', book!.id); nav('/library')
  }

  const loose = res.filter(r => !r.unit_id || !units.some(u => u.id === r.unit_id))

  return (
    <div className="stack" style={{ gap: 18 }}>
      <div className="card row wrap" style={{ gap: 20, alignItems: 'flex-start' }}>
        <div style={{ width: 120, flex: 'none', boxShadow: 'var(--shadow)', borderRadius: 14, overflow: 'hidden' }}><SubjectCover subject={book.subject} image={book.cover_url} height={160} /></div>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div className="row wrap" style={{ gap: 6 }}><span className="chip primary">{book.subject}</span><CurriculumChip value={book.curriculum} /></div>
          <h1 style={{ marginTop: 8 }}>{book.title}</h1>
          {book.book_author && <div className="muted">by {book.book_author}</div>}
          {book.description && <p className="muted" style={{ marginTop: 8 }}>{book.description}</p>}
          <Link to={`/u/${book.author.id}`} className="row" style={{ gap: 8, color: 'var(--text)', marginTop: 6 }}><Avatar url={book.author.avatar_url} name={book.author.display_name} size={24} /> Listed by <b>{book.author.display_name}</b><NameBadges p={book.author} size={14} /></Link>
        </div>
        <div className="row wrap">
          {book.file_path && <button className="btn" onClick={openBook}><Download /> Open book</button>}
          {mine && <label className="btn"><ImagePlus /> Cover<input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={e => uploadCover(e.target.files?.[0])} /></label>}
          {mine && <label className="btn"><Upload /> {book.file_path ? 'Replace file' : 'Upload book'}<input hidden type="file" accept=".pdf,.epub" onChange={e => uploadBook(e.target.files?.[0])} /></label>}
          {(mine || profile?.is_owner) && <button className="btn danger" onClick={delBook}><Trash2 /></button>}
        </div>
      </div>

      {units.map((u, i) => {
        const list = res.filter(r => r.unit_id === u.id)
        return (
          <section key={u.id}>
            <div className="section-title" style={{ marginTop: 10 }}>
              <h2>Unit {i + 1} · {u.title}</h2>
              {mine && <div className="row" style={{ gap: 4 }}>
                <button className="btn ghost sm" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp /></button>
                <button className="btn ghost sm" onClick={() => move(i, 1)} disabled={i === units.length - 1}><ArrowDown /></button>
                <Link className="btn sm" to={`/create?book=${book.id}&unit=${u.id}`}><Plus /> Resource</Link>
                <button className="btn ghost sm danger" onClick={() => delUnit(u)}><Trash2 /></button>
              </div>}
            </div>
            {list.length === 0 ? <div className="faint">No resources in this unit yet.</div> : <div className="grid cols-3">{list.map(r => <ResourceCard key={r.id} r={r} showStatus={mine} />)}</div>}
          </section>
        )
      })}

      {mine && (
        <div className="card row wrap">
          <input className="input" style={{ flex: 1, minWidth: 200 }} placeholder={`Unit ${units.length + 1} title, e.g. "Cell biology"`} value={newUnit} onChange={e => setNewUnit(e.target.value)} onKeyDown={e => e.key === 'Enter' && addUnit()} />
          <button className="btn primary" onClick={addUnit}><Plus /> Add unit</button>
        </div>
      )}
      {loose.length > 0 && <><div className="section-title"><h2>Other resources for this book</h2></div><div className="grid cols-3">{loose.map(r => <ResourceCard key={r.id} r={r} showStatus={mine} />)}</div></>}
    </div>
  )
}
