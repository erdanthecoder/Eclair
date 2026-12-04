import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pin, PinOff, Trash2, Wand2, FileText } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { saveNote, createRevision, addCardsTo, addQuestionsTo, type Note } from '../lib/notes'
import { useAutosave } from '../lib/useAutosave'
import { NoteEditor } from '../components/NoteEditor'
import { NotesMagic } from '../components/NotesMagic'
import { QuickzyButton } from '../components/QuickzyButton'
import { pairsFromNotes } from '../lib/quickzy'
import { useToast } from '../components/Toast'

export default function NotePage() {
  const { id } = useParams()
  const { profile } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [note, setNote] = useState<(Note & { resource: { id: string; title: string; subject: string } | null }) | null | undefined>(undefined)
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [magic, setMagic] = useState<null | 'cards' | 'questions'>(null)
  const revisionId = useRef<string | null>(null)

  useEffect(() => {
    if (!id) return
    supabase.from('edu_notes').select('*, resource:edu_resources(id, title, subject)').eq('id', id).maybeSingle().then(({ data, error }) => {
      if (error) { toast(errMsg(error), 'error'); setNote(null); return }
      setNote(data as never); setTitle(data?.title ?? ''); setBody(data?.body ?? '')
    })
  }, [id, toast])

  const state = useAutosave({ title, body }, v => saveNote(id!, { title: v.title.trim().slice(0, 160) || 'Untitled note', body: v.body }), !!note)

  if (note === undefined) return <div className="skeleton" style={{ height: 420 }} />
  if (note === null) return <div className="empty"><h2>Note not found</h2><Link to="/library?tab=notes" className="btn">Back to notes</Link></div>

  async function togglePin() {
    const pinned = !note!.pinned
    try { await saveNote(note!.id, { pinned }); setNote({ ...note!, pinned }) } catch (e) { toast(errMsg(e), 'error') }
  }
  async function remove() {
    if (!confirm('Delete this note? This cannot be undone.')) return
    const { error } = await supabase.from('edu_notes').delete().eq('id', note!.id)
    if (error) return toast(errMsg(error), 'error')
    toast('Note deleted'); nav('/library?tab=notes')
  }
  async function ensureRevision() {
    revisionId.current ??= await createRevision(profile!.id, title || 'My notes', note!.resource?.subject ?? 'General', body)
    return revisionId.current
  }

  return (
    <div className="note-page stack" style={{ gap: 14 }}>
      <div className="row between wrap" style={{ gap: 10 }}>
        <Link to="/library?tab=notes" className="btn ghost sm" viewTransition><ArrowLeft /> All notes</Link>
        <div className="row" style={{ gap: 6 }}>
          <QuickzyButton small title={title || 'My notes'} subject={note.resource?.subject} id={note.id} cards={pairsFromNotes(body)} />
          <button className="btn sm" disabled={!body.trim()} onClick={() => setMagic('cards')}><Wand2 /> Flashcards and quiz</button>
          <button className="btn ghost sm" onClick={togglePin} title={note.pinned ? 'Unpin' : 'Pin to top'}>{note.pinned ? <PinOff /> : <Pin />}</button>
          <button className="btn ghost sm danger" onClick={remove} title="Delete note"><Trash2 /></button>
        </div>
      </div>
      <input className="note-title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Note title" maxLength={160} />
      {note.resource && <Link to={`/r/${note.resource.id}`} className="nb-res" viewTransition><FileText size={14} /> Notes for {note.resource.title}</Link>}
      <NoteEditor value={body} onChange={setBody} saveState={state} autoFocus={!body} minRows={16} />
      {magic && profile && (
        <NotesMagic body={body} mode={magic} haveFronts={[]} havePrompts={[]} onClose={() => setMagic(null)}
          onUseExample={t => setBody(b => (b.trim() ? b.trimEnd() + '\n\n' : '') + t)}
          onAddCards={async p => { try { const rid = await ensureRevision(); await addCardsTo(rid, p); nav(`/r/${rid}?mode=cards`) } catch (e) { toast(errMsg(e), 'error') } }}
          onAddAll={async (p, q) => { try { const rid = await ensureRevision(); if (p.length) await addCardsTo(rid, p); if (q.length) await addQuestionsTo(rid, q); nav(`/r/${rid}?mode=${p.length ? 'cards' : 'quiz'}`) } catch (e) { toast(errMsg(e), 'error') } }}
          onAddQuestions={async q => { try { const rid = await ensureRevision(); await addQuestionsTo(rid, q); nav(`/r/${rid}?mode=quiz`) } catch (e) { toast(errMsg(e), 'error') } }} />
      )}
    </div>
  )
}
