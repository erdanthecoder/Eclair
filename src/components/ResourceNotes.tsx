import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Wand2, NotebookPen } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useGame } from '../lib/gamectx'
import { errMsg } from '../lib/supabase'
import { getResourceNote, ensureResourceNote, saveNote, createRevision, addCardsTo, addQuestionsTo, type Note } from '../lib/notes'
import { useAutosave } from '../lib/useAutosave'
import { NoteEditor } from './NoteEditor'
import { NotesMagic } from './NotesMagic'
import { QuickzyButton } from './QuickzyButton'
import { pairsFromNotes } from '../lib/quickzy'
import { useToast } from './Toast'

/** "My notes" for one resource: private to the learner, saved as they type. */
export function ResourceNotes({ resource, onHasNote }: { resource: { id: string; title: string; subject: string }; onHasNote?: (has: boolean) => void }) {
  const { profile } = useAuth()
  const { track } = useGame()
  const toast = useToast()
  const nav = useNavigate()
  const [note, setNote] = useState<Note | null | undefined>(undefined)
  const [body, setBody] = useState('')
  const [magic, setMagic] = useState<null | 'cards' | 'questions'>(null)
  const revisionId = useRef<string | null>(null)
  const creating = useRef<Promise<Note> | null>(null)

  useEffect(() => {
    if (!profile) return
    getResourceNote(profile.id, resource.id).then(n => { setNote(n); setBody(n?.body ?? '') }).catch(e => { toast(errMsg(e), 'error'); setNote(null) })
  }, [profile, resource.id, toast])

  const state = useAutosave(body, async v => {
    if (!profile) return
    let n = note
    if (!n) {
      creating.current ??= ensureResourceNote(profile.id, resource.id, resource.title).then(r => {
        if (r.created) track('note', 1, { resourceId: resource.id, subject: resource.subject, label: 'New note' })
        return r.note
      })
      n = await creating.current
      setNote(n); onHasNote?.(true)
    }
    await saveNote(n.id, { body: v })
  }, note !== undefined)

  async function ensureRevision() {
    if (!profile) throw new Error('Not signed in')
    revisionId.current ??= await createRevision(profile.id, resource.title, resource.subject, body)
    return revisionId.current
  }

  if (note === undefined) return <div className="skeleton" style={{ height: 320 }} />
  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="row between wrap" style={{ gap: 10 }}>
        <div className="row" style={{ gap: 10 }}>
          <NotebookPen size={20} />
          <div><b>My notes</b><div className="faint">Only you can see these. Select text while reading to add it here.</div></div>
        </div>
        <div className="row wrap" style={{ gap: 6 }}>
          <QuickzyButton small title={`${resource.title}: my notes`} subject={resource.subject} id={resource.id} cards={pairsFromNotes(body)} />
          <button className="btn sm" disabled={!body.trim()} onClick={() => setMagic('cards')}><Wand2 /> Turn into flashcards and a quiz</button>
        </div>
      </div>
      <NoteEditor value={body} onChange={setBody} saveState={state} />
      {magic && profile && (
        <NotesMagic body={body} mode={magic} haveFronts={[]} havePrompts={[]} onClose={() => setMagic(null)}
          onUseExample={t => { setBody(b => (b.trim() ? b.trimEnd() + '\n\n' : '') + t) }}
          onAddCards={async p => {
            try { const rid = await ensureRevision(); await addCardsTo(rid, p); toast(`${p.length} flashcards ready in "My revision"`); nav(`/r/${rid}?mode=cards`) }
            catch (e) { toast(errMsg(e), 'error') }
          }}
          onAddAll={async (p, q) => {
            try {
              const rid = await ensureRevision()
              if (p.length) await addCardsTo(rid, p)
              if (q.length) await addQuestionsTo(rid, q)
              toast(`${p.length} flashcards and ${q.length} questions ready in "My revision"`)
              nav(`/r/${rid}?mode=${p.length ? 'cards' : 'quiz'}`)
            } catch (e) { toast(errMsg(e), 'error') }
          }}
          onAddQuestions={async q => {
            try { const rid = await ensureRevision(); await addQuestionsTo(rid, q); toast(`${q.length} questions ready in "My revision"`); nav(`/r/${rid}?mode=quiz`) }
            catch (e) { toast(errMsg(e), 'error') }
          }} />
      )}
    </div>
  )
}
