import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Plus, Trash2, Upload, FileText, Eye, PenLine, Save, Globe, Lock, Sigma, Zap, ImagePlus, X, Wand2 } from 'lucide-react'
import { supabase, errMsg, safeName, publicUrl } from '../lib/supabase'
import { SubjectCover } from '../components/Art'
import { NotesMagic, type GenMcq } from '../components/NotesMagic'
import { useAuth } from '../lib/auth'
import type { Book, FileRef, Resource, ResourceKind, Unit } from '../lib/types'
import { KIND_LABEL, SUBJECTS, CURRICULA, type Curriculum } from '../lib/types'
import { CurriculumPicker } from '../components/CurriculumPicker'
import { Markdown } from '../components/Markdown'
import { useToast } from '../components/Toast'

type QDraft = { kind: 'mcq' | 'written'; prompt: string; options: string[]; correct_index: number; model_answer: string; keywords: string; explanation: string }
type CDraft = { front: string; back: string }

const FORMULA_HELP = `Write formulas with LaTeX between dollar signs:

Inline: $E = mc^2$

Block:
$$x = \\frac{-b \\pm \\sqrt{b^2-4ac}}{2a}$$

Word equation: **glucose + oxygen → carbon dioxide + water**`

export default function Editor() {
  const { id } = useParams()
  const [sp] = useSearchParams()
  const nav = useNavigate()
  const toast = useToast()
  const { profile } = useAuth()
  const [title, setTitle] = useState('')
  const [subject, setSubject] = useState('Mathematics')
  const [level, setLevel] = useState('')
  const [curriculum, setCurriculum] = useState<Curriculum | null>(null)
  const curDefaulted = useRef(false)
  const [kind, setKind] = useState<ResourceKind>('guide')
  const [summary, setSummary] = useState('')
  const [body, setBody] = useState('')
  const [cover, setCover] = useState<string | null>(null)
  const [visibility, setVisibility] = useState<'private' | 'public'>('private')
  const [files, setFiles] = useState<FileRef[]>([])
  const [bookId, setBookId] = useState<string>(sp.get('book') ?? '')
  const [unitId, setUnitId] = useState<string>(sp.get('unit') ?? '')
  const [books, setBooks] = useState<Book[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [qs, setQs] = useState<QDraft[]>([])
  const [cards, setCards] = useState<CDraft[]>([])
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)

  useEffect(() => {
    if (!profile || id || curDefaulted.current) return
    curDefaulted.current = true
    setCurriculum(profile.curriculum)
  }, [profile, id])

  useEffect(() => {
    if (!profile) return
    supabase.from('edu_books').select('*').eq('author_id', profile.id).order('created_at').then(({ data }) => setBooks((data ?? []) as Book[]))
  }, [profile])
  useEffect(() => {
    if (!bookId) { setUnits([]); return }
    supabase.from('edu_units').select('*').eq('book_id', bookId).order('position').then(({ data }) => setUnits((data ?? []) as Unit[]))
  }, [bookId])

  useEffect(() => {
    if (!id) return
    ;(async () => {
      const { data } = await supabase.from('edu_resources').select('*').eq('id', id).maybeSingle()
      const r = data as Resource | null
      if (!r || r.author_id !== profile?.id) { toast('You can only edit your own resources', 'error'); nav('/library'); return }
      setTitle(r.title); setSubject(r.subject); setLevel(r.level); setCurriculum(r.curriculum); curDefaulted.current = true; setKind(r.kind); setSummary(r.summary); setBody(r.body)
      setVisibility(r.visibility); setFiles(r.files); setCover(r.cover_url); setBookId(r.book_id ?? ''); setUnitId(r.unit_id ?? '')
      const { data: q } = await supabase.from('edu_questions').select('*').eq('resource_id', id).order('position')
      setQs((q ?? []).map(x => ({ kind: x.kind, prompt: x.prompt, options: x.options, correct_index: x.correct_index ?? 0, model_answer: x.model_answer, keywords: (x.keywords ?? []).join(', '), explanation: x.explanation })))
      const { data: c } = await supabase.from('edu_flashcards').select('*').eq('resource_id', id).order('position')
      setCards((c ?? []).map(x => ({ front: x.front, back: x.back })))
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  async function upload(list: FileList | null) {
    if (!list || !profile) return
    setUploading(true)
    for (const f of Array.from(list)) {
      if (f.size > 50 * 1024 * 1024) { toast(`${f.name} is over 50 MB`, 'error'); continue }
      const path = `${profile.id}/${crypto.randomUUID()}-${safeName(f.name)}`
      const { error } = await supabase.storage.from('edu-files').upload(path, f, { contentType: f.type, upsert: false })
      if (error) toast(`${f.name}: ${errMsg(error)}`, 'error')
      else setFiles(x => [...x, { name: f.name, path, size: f.size, type: f.type }])
    }
    setUploading(false)
  }

  async function uploadImage(f: File | undefined, kind: 'cover' | 'inline') {
    if (!f || !profile) return null
    if (!f.type.startsWith('image/')) { toast('Please choose an image', 'error'); return null }
    if (f.size > 5 * 1024 * 1024) { toast('Images must be under 5 MB', 'error'); return null }
    const path = `${profile.id}/${kind}/${crypto.randomUUID()}-${safeName(f.name)}`
    const { error } = await supabase.storage.from('edu-images').upload(path, f, { contentType: f.type })
    if (error) { toast(errMsg(error), 'error'); return null }
    return publicUrl('edu-images', path)
  }
  async function insertImage(f: File | undefined) {
    const url = await uploadImage(f, 'inline')
    if (!url) return
    const alt = (f!.name.replace(/\.[^.]+$/, '') || 'image').replace(/[[\]]/g, '')
    setBody(b => `${b}${b && !b.endsWith('\n') ? '\n\n' : ''}![${alt}](${url})\n`)
    toast('Picture added to your explanation')
  }

  const [magic, setMagic] = useState<null | 'cards' | 'questions'>(null)
  function addGenCards(pairs: { term: string; def: string }[]) {
    setCards(c => [...c.filter(x => x.front.trim() || x.back.trim()), ...pairs.map(p => ({ front: p.term, back: p.def }))])
    toast(`✦ ${pairs.length} flashcard${pairs.length > 1 ? 's' : ''} added. Scroll down to see them.`)
  }
  function addGenQuestions(mcqs: GenMcq[]) {
    setQs(q => [...q, ...mcqs.map(m => ({ kind: 'mcq' as const, prompt: m.prompt, options: m.options, correct_index: m.correct_index, model_answer: '', keywords: '', explanation: m.explanation }))])
    toast(`✦ ${mcqs.length} question${mcqs.length > 1 ? 's' : ''} added`)
  }

  const updQ = (i: number, patch: Partial<QDraft>) => setQs(x => x.map((q, k) => (k === i ? { ...q, ...patch } : q)))
  const updC = (i: number, patch: Partial<CDraft>) => setCards(x => x.map((c, k) => (k === i ? { ...c, ...patch } : c)))

  async function save() {
    if (!profile) return
    if (title.trim().length < 2) return toast('Give your resource a title', 'error')
    for (const [i, q] of qs.entries()) {
      if (!q.prompt.trim()) return toast(`Question ${i + 1} needs a prompt`, 'error')
      if (q.kind === 'mcq' && q.options.filter(o => o.trim()).length < 2) return toast(`Question ${i + 1} needs at least 2 options`, 'error')
    }
    setBusy(true)
    try {
      const row = {
        title: title.trim(), subject, level: level.trim(), kind, summary: summary.trim(), body, visibility, files,
        cover_url: cover, curriculum, book_id: bookId || null, unit_id: unitId || null, author_id: profile.id,
      }
      let rid = id
      if (id) {
        const { error } = await supabase.from('edu_resources').update(row).eq('id', id)
        if (error) throw error
        await supabase.from('edu_questions').delete().eq('resource_id', id)
        await supabase.from('edu_flashcards').delete().eq('resource_id', id)
      } else {
        const { data, error } = await supabase.from('edu_resources').insert(row).select('id').single()
        if (error) throw error
        rid = data.id
      }
      if (qs.length) {
        const { error } = await supabase.from('edu_questions').insert(qs.map((q, i) => {
          const opts = q.options.map(o => o.trim()).filter(Boolean)
          return {
            resource_id: rid, kind: q.kind, prompt: q.prompt, position: i, explanation: q.explanation,
            options: q.kind === 'mcq' ? opts : [], correct_index: q.kind === 'mcq' ? Math.min(q.correct_index, opts.length - 1) : null,
            model_answer: q.kind === 'written' ? q.model_answer : '',
            keywords: q.kind === 'written' ? q.keywords.split(',').map(s => s.trim()).filter(Boolean).slice(0, 20) : [],
          }
        }))
        if (error) throw error
      }
      if (cards.length) {
        const { error } = await supabase.from('edu_flashcards').insert(cards.filter(c => c.front.trim() && c.back.trim()).map((c, i) => ({ resource_id: rid, front: c.front, back: c.back, position: i })))
        if (error) throw error
      }
      toast(visibility === 'public' ? (profile.is_owner ? 'Published' : `Submitted for review (${profile.go_plus ? '1–3' : '4–7'} days)`) : 'Saved privately')
      nav(`/r/${rid}`)
    } catch (e) { toast(errMsg(e), 'error') }
    setBusy(false)
  }

  return (
    <div className="stack" style={{ maxWidth: 900, gap: 18 }}>
      <div className="row between wrap">
        <div><div className="eyebrow">{id ? 'Editing' : 'New'}</div><h1 style={{ margin: 0 }}>{id ? <>Edit <em>resource</em></> : <>Create a <em>resource</em></>}</h1></div>
        <button className="btn primary" onClick={save} disabled={busy}><Save /> {busy ? 'Saving…' : visibility === 'public' ? 'Save & submit' : 'Save'}</button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'relative' }}>
        <SubjectCover subject={subject} image={cover} height={170} />
        <div className="row" style={{ position: 'absolute', right: 12, bottom: 12, gap: 6 }}>
          {cover && <button className="btn sm" onClick={() => setCover(null)}><X /> Remove</button>}
          <label className="btn sm"><ImagePlus /> {cover ? 'Change cover' : 'Add cover picture'}
            <input hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={async e => { const u = await uploadImage(e.target.files?.[0], 'cover'); if (u) setCover(u); e.target.value = '' }} />
          </label>
        </div>
      </div>

      <div className="card stack">
        <label className="field">Title<input className="input" maxLength={160} value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Quadratic equations — every method explained" /></label>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          <label className="field">Subject<select className="input" value={subject} onChange={e => setSubject(e.target.value)}>{SUBJECTS.map(s => <option key={s}>{s}</option>)}</select></label>
          <label className="field">Type<select className="input" value={kind} onChange={e => setKind(e.target.value as ResourceKind)}>{Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>
          <label className="field">Level<input className="input" list="level-options" maxLength={60} value={level} onChange={e => setLevel(e.target.value)} placeholder={curriculum ? `e.g. ${CURRICULA.find(c => c.id === curriculum)!.levels.slice(0, 3).join(', ')}` : 'Pick a system for suggestions'} />
            <datalist id="level-options">{(CURRICULA.find(c => c.id === curriculum)?.levels ?? CURRICULA.flatMap(c => c.levels)).map(l => <option key={l} value={l} />)}</datalist></label>
        </div>
        <div className="field">Education system
          <CurriculumPicker value={curriculum} onChange={c => { setCurriculum(c); if (c && level && !CURRICULA.find(x => x.id === c)!.levels.includes(level)) setLevel('') }} allLabel="Any" />
        </div>
        <label className="field">Short summary<textarea className="input" rows={2} maxLength={500} value={summary} onChange={e => setSummary(e.target.value)} placeholder="One or two sentences students see first." /></label>
        {books.length > 0 && (
          <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
            <label className="field">Book<select className="input" value={bookId} onChange={e => { setBookId(e.target.value); setUnitId('') }}><option value="">— none —</option>{books.map(b => <option key={b.id} value={b.id}>{b.title}</option>)}</select></label>
            <label className="field">Unit<select className="input" value={unitId} disabled={!bookId} onChange={e => setUnitId(e.target.value)}><option value="">— none —</option>{units.map(u => <option key={u.id} value={u.id}>{u.title}</option>)}</select></label>
          </div>
        )}
      </div>

      <div className="card stack">
        <div className="row between wrap">
          <h2 style={{ margin: 0 }}>Explanation, methods & formulas</h2>
          <div className="tabs"><button className={!preview ? 'on' : ''} onClick={() => setPreview(false)}><PenLine size={14} /> Write</button><button className={preview ? 'on' : ''} onClick={() => setPreview(true)}><Eye size={14} /> Preview</button></div>
        </div>
        {preview ? (body ? <Markdown>{body}</Markdown> : <div className="faint">Nothing to preview yet.</div>)
          : <textarea className="input mono" rows={14} maxLength={60000} value={body} onChange={e => setBody(e.target.value)} placeholder={FORMULA_HELP} />}
        <label className="btn sm" style={{ alignSelf: 'flex-start' }}><ImagePlus /> Insert picture or diagram
          <input hidden type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e => { insertImage(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        <div className="faint"><Sigma size={13} style={{ verticalAlign: -2 }} /> Markdown + LaTeX supported: <code>$a^2+b^2=c^2$</code>, headings with <code>#</code>, tables, lists.</div>
      </div>

      <div className="card stack">
        <h2 style={{ margin: 0 }}>Presentations, documents & books</h2>
        <p className="faint" style={{ margin: 0 }}>PDF, PowerPoint, Word, EPUB and images, up to 50 MB each. Files are private until your resource is approved.</p>
        {files.map((f, i) => (
          <div key={f.path} className="file-row"><FileText /><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</span>
            <button className="btn ghost sm" onClick={() => setFiles(x => x.filter((_, k) => k !== i))} aria-label="Remove"><Trash2 /></button></div>
        ))}
        <label className="btn" style={{ alignSelf: 'flex-start' }}>
          <Upload /> {uploading ? 'Uploading…' : 'Upload files'}
          <input type="file" multiple hidden accept=".pdf,.ppt,.pptx,.doc,.docx,.epub,.txt,image/png,image/jpeg" onChange={e => { upload(e.target.files); e.target.value = '' }} />
        </label>
      </div>

      <div className="card stack">
        <div className="row between wrap"><h2 style={{ margin: 0 }}>Questions</h2>
          <div className="row wrap">
            <button className="btn sm primary" onClick={() => setMagic('questions')} title="Make quiz questions from the key words in your explanation"><Wand2 /> Make from my notes</button>
            <button className="btn sm" onClick={() => setQs(x => [...x, { kind: 'mcq', prompt: '', options: ['', '', '', ''], correct_index: 0, model_answer: '', keywords: '', explanation: '' }])}><Plus /> Multiple choice</button>
            <button className="btn sm" onClick={() => setQs(x => [...x, { kind: 'written', prompt: '', options: [], correct_index: 0, model_answer: '', keywords: '', explanation: '' }])}><Plus /> Explain-it-back</button>
          </div></div>
        {qs.length === 0 && <div className="faint">Add multiple choice questions, or written questions where students explain in their own words and see which key ideas they covered.</div>}
        {qs.map((q, i) => (
          <div key={i} className="editor-item">
            <div className="row between"><b>{i + 1}. {q.kind === 'mcq' ? 'Multiple choice' : 'Explain it back'}</b><button className="btn ghost sm" onClick={() => setQs(x => x.filter((_, k) => k !== i))}><Trash2 /></button></div>
            <textarea className="input" rows={2} placeholder="Question (Markdown & LaTeX ok)" value={q.prompt} onChange={e => updQ(i, { prompt: e.target.value })} />
            {q.kind === 'mcq' ? (
              <div className="stack" style={{ gap: 8 }}>
                {q.options.map((o, k) => (
                  <div key={k} className="row">
                    <input type="radio" name={`c${i}`} checked={q.correct_index === k} onChange={() => updQ(i, { correct_index: k })} aria-label="Correct answer" />
                    <input className="input" placeholder={`Option ${String.fromCharCode(65 + k)}`} value={o} onChange={e => updQ(i, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} />
                    {q.options.length > 2 && <button className="btn ghost sm" onClick={() => updQ(i, { options: q.options.filter((_, j) => j !== k), correct_index: 0 })}><Trash2 /></button>}
                  </div>
                ))}
                {q.options.length < 6 && <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => updQ(i, { options: [...q.options, ''] })}><Plus /> Option</button>}
                <div className="faint">Select the radio button next to the correct answer.</div>
              </div>
            ) : (
              <>
                <textarea className="input" rows={3} placeholder="Model answer" value={q.model_answer} onChange={e => updQ(i, { model_answer: e.target.value })} />
                <input className="input" placeholder="Key ideas, comma separated (e.g. chlorophyll, light energy, glucose)" value={q.keywords} onChange={e => updQ(i, { keywords: e.target.value })} />
              </>
            )}
            <input className="input" placeholder="Explanation shown after answering (optional)" value={q.explanation} onChange={e => updQ(i, { explanation: e.target.value })} />
          </div>
        ))}
      </div>

      <div className="card stack">
        <div className="row between wrap"><h2 style={{ margin: 0 }}>Flashcards</h2>
          <div className="row"><button className="btn sm primary" onClick={() => setMagic('cards')} title="Make flashcards from the key words in your explanation"><Wand2 /> Make from my notes</button><button className="btn sm" onClick={() => setCards(x => [...x, { front: '', back: '' }])}><Plus /> Card</button></div></div>
        {cards.map((c, i) => (
          <div key={i} className="editor-item">
            <div className="row between"><b>Card {i + 1}</b><button className="btn ghost sm" onClick={() => setCards(x => x.filter((_, k) => k !== i))}><Trash2 /></button></div>
            <div className="grid cols-2" style={{ gap: 8 }}>
              <textarea className="input" rows={2} placeholder="Front — term or question" value={c.front} onChange={e => updC(i, { front: e.target.value })} />
              <textarea className="input" rows={2} placeholder="Back — definition or answer" value={c.back} onChange={e => updC(i, { back: e.target.value })} />
            </div>
          </div>
        ))}
        {cards.length === 0 && <div className="faint">Flashcards use spaced repetition — they come back right before you'd forget them.</div>}
      </div>

      <div className="card stack">
        <h2 style={{ margin: 0 }}>Who can see this?</h2>
        <div className="grid cols-2" style={{ gap: 10 }}>
          <button className={`opt ${visibility === 'private' ? 'correct' : ''}`} onClick={() => setVisibility('private')}><Lock /><span><b>Private</b><br /><span className="faint">Your own revision. Only you can see it.</span></span></button>
          <button className={`opt ${visibility === 'public' ? 'correct' : ''}`} onClick={() => setVisibility('public')}><Globe /><span><b>Publish to Discover</b><br /><span className="faint">
            {profile?.is_owner ? 'Owner: published instantly.' : profile?.go_plus ? <><Zap size={12} /> Go+ priority review in 1–3 days.</> : 'Reviewed for quality in 4–7 days.'}</span></span></button>
        </div>
      </div>

      <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary lg" onClick={save} disabled={busy}><Save /> {busy ? 'Saving…' : visibility === 'public' ? 'Save & submit' : 'Save'}</button></div>
      {magic && <NotesMagic body={body} mode={magic} onClose={() => setMagic(null)}
        haveFronts={cards.map(c => c.front.trim().toLowerCase())} havePrompts={qs.map(q => q.prompt)}
        onAddCards={addGenCards} onAddQuestions={addGenQuestions}
        onUseExample={t => { setBody(b => (b.trim() ? b.trimEnd() + '\n\n' : '') + t); toast('Example added to your notes. Now pick what to make.') }} />}
    </div>
  )
}
