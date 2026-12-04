import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Pin, NotebookPen, FileText } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useGame } from '../lib/gamectx'
import { useToast } from '../components/Toast'
import type { Note } from '../lib/notes'

type Row = Note & { resource: { id: string; title: string; subject: string } | null }

function when(iso: string) {
  const d = new Date(iso), now = new Date()
  const days = Math.floor((now.getTime() - d.getTime()) / 86400000)
  if (days === 0) return `Today, ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
  if (days === 1) return 'Yesterday'
  if (days < 7) return d.toLocaleDateString(undefined, { weekday: 'long' })
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}
const snippet = (b: string) => b.replace(/[#>*_`$-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 140)

export default function Notebook({ embedded }: { embedded?: boolean }) {
  const { profile } = useAuth()
  const { track } = useGame()
  const toast = useToast()
  const nav = useNavigate()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [q, setQ] = useState('')

  useEffect(() => {
    if (!profile) return
    supabase.from('edu_notes').select('*, resource:edu_resources(id, title, subject)').eq('user_id', profile.id).order('pinned', { ascending: false }).order('updated_at', { ascending: false })
      .then(({ data, error }) => { if (error) { toast(errMsg(error), 'error'); setRows([]) } else setRows((data ?? []) as unknown as Row[]) })
  }, [profile, toast])

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (!rows) return null
    return t ? rows.filter(r => (r.title + ' ' + r.body + ' ' + (r.resource?.title ?? '')).toLowerCase().includes(t)) : rows
  }, [rows, q])

  async function newNote() {
    if (!profile) return
    const { data, error } = await supabase.from('edu_notes').insert({ user_id: profile.id, title: 'Untitled note' }).select('id').single()
    if (error) return toast(errMsg(error), 'error')
    track('note', 1, { label: 'New note' })
    nav(`/notes/${data.id}`)
  }

  return (
    <div className="stack" style={{ gap: 16 }}>
      {!embedded && <div><div className="eyebrow">Your notebook</div><h1 style={{ margin: 0 }}>Notes</h1></div>}
      <div className="row wrap" style={{ gap: 10 }}>
        <label className="nb-search">
          <Search size={17} />
          <input placeholder="Search your notes" value={q} onChange={e => setQ(e.target.value)} />
        </label>
        <button className="btn primary" onClick={newNote}><Plus /> New note</button>
      </div>

      {shown === null ? <div className="nb-grid">{[1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 150 }} />)}</div>
        : shown.length === 0 ? (
          <div className="empty">
            <NotebookPen />
            <h3 style={{ margin: '4px 0' }}>{q ? 'No notes match that search' : 'Your notebook is empty'}</h3>
            <p className="muted" style={{ margin: 0 }}>{q ? 'Try another word.' : 'Start a note here, or open any resource and use the My notes tab. Highlight text while reading to save it.'}</p>
          </div>
        ) : (
          <div className="nb-grid">
            {shown.map(n => (
              <Link key={n.id} to={`/notes/${n.id}`} viewTransition className="nb-card">
                <div className="row between" style={{ gap: 8 }}>
                  <b className="nb-title">{n.title}</b>
                  {n.pinned && <Pin size={15} className="nb-pin" />}
                </div>
                <p className="nb-snip">{snippet(n.body) || <span className="faint">Empty note</span>}</p>
                <div className="nb-meta">
                  {n.resource && <span className="nb-res"><FileText size={13} /> {n.resource.title}</span>}
                  <span className="faint">{when(n.updated_at)}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
    </div>
  )
}
