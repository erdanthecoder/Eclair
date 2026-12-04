import { useEffect, useRef, useState } from 'react'
import { X, Loader2, Cpu, Download, Wand2, MonitorSmartphone, Check } from 'lucide-react'
import { aiStatus, generateFromNotes, type AiStatus } from '../lib/localai'
import { extractPairs, type Pair } from '../lib/autogen'
import type { GenMcq } from './NotesMagic'
import { QuickzyButton } from './QuickzyButton'

/** Plain text from a resource's markdown, so the AI reads words, not symbols. */
function plain(md: string) {
  return md.replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^[#>\-*+\s]+/gm, '').replace(/[*_`|]/g, '').replace(/\n{3,}/g, '\n\n').trim()
}

/** Free on-device AI reads a resource and makes a quiz you play in Quickzy. */
export function AiGame({ title, subject, id, body, onClose }: { title: string; subject: string; id: string; body: string; onClose: () => void }) {
  const [status, setStatus] = useState<AiStatus | 'checking'>('checking')
  const [phase, setPhase] = useState<'idle' | 'downloading' | 'thinking' | 'done' | 'error'>('idle')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ cards: Pair[]; mcqs: GenMcq[] } | null>(null)
  const abort = useRef<AbortController | null>(null)
  const text = plain(body)
  const pairs = extractPairs(body)

  useEffect(() => { aiStatus().then(setStatus) }, [])
  useEffect(() => () => abort.current?.abort(), [])

  async function run() {
    abort.current = new AbortController()
    setError(''); setResult(null)
    setPhase(status === 'ready' ? 'thinking' : 'downloading')
    try {
      const r = await generateFromNotes(text, p => { setProgress(p); if (p >= 1) setPhase('thinking') }, abort.current.signal)
      if (r.mcqs.length + r.cards.length < 2) throw new Error('The AI could not find enough in this resource to make a game.')
      setResult(r); setPhase('done'); setStatus('ready')
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setError((e as Error).message || 'Something went wrong. Try again.'); setPhase('error')
    }
  }

  const noAi = status === 'unsupported' || status === 'unavailable'
  return (
    <div className="modal-back" onMouseDown={onClose}>
      <div className="modal aigame" onMouseDown={e => e.stopPropagation()} role="dialog" aria-label="Make a Quickzy game with free AI">
        <div className="row between">
          <div className="row" style={{ gap: 12 }}>
            <div className="nm-icon"><Wand2 /></div>
            <div><h2 style={{ margin: 0 }}>Make a quiz game</h2><div className="faint">From {title}, played in Quickzy</div></div>
          </div>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close"><X /></button>
        </div>

        {status === 'checking' && <div className="nm-help row" style={{ gap: 10 }}><Loader2 className="spin" /> Checking whether this device can run the free AI</div>}

        {noAi && (
          <div className="stack nm-help">
            <div className="row" style={{ gap: 8 }}><MonitorSmartphone /><b>This device can't run the free AI</b></div>
            <p className="muted" style={{ margin: 0 }}>The free AI runs on your own computer, so it needs Chrome or Edge on a laptop or desktop. Phones and tablets can't run it yet.</p>
            {pairs.length >= 2
              ? <><p className="muted" style={{ margin: 0 }}>You can still play a game made from the {pairs.length} key words in this resource.</p>
                  <div><QuickzyButton title={title} subject={subject} id={id} cards={pairs} label={`Play ${pairs.length} key words in Quickzy`} /></div></>
              : <p className="muted" style={{ margin: 0 }}>Open it on a computer with Chrome to make a game from this resource.</p>}
          </div>
        )}

        {!noAi && status !== 'checking' && (phase === 'idle' || phase === 'error') && (
          <div className="stack nm-help">
            <div className="row" style={{ gap: 8 }}><Cpu /><b>Free AI, on your computer</b></div>
            <p className="muted" style={{ margin: 0 }}>It reads this resource and writes multiple-choice questions and flashcards, then you play them as a game in Quickzy. Nothing is sent anywhere and it costs nothing.
              {status === 'needs-download' && ' The first time, your browser downloads the AI once (a few gigabytes, best on Wi-Fi).'}</p>
            {phase === 'error' && <div className="auth-msg err" role="alert">{error}</div>}
            <button className="btn primary" style={{ alignSelf: 'flex-start' }} onClick={run} disabled={text.length < 80}>
              {status === 'needs-download' ? <><Download /> Download and make the game</> : <><Wand2 /> Make the game</>}
            </button>
            {text.length < 80 && <span className="faint">This resource has too little text for the AI.</span>}
          </div>
        )}

        {(phase === 'downloading' || phase === 'thinking') && (
          <div className="stack nm-help" aria-live="polite">
            <div className="row" style={{ gap: 10 }}><Loader2 className="spin" /><b>{phase === 'downloading' ? 'Downloading the free AI (only the first time)' : 'Reading the resource and writing questions'}</b></div>
            {phase === 'downloading'
              ? <><div className="progress"><div style={{ width: `${Math.round(progress * 100)}%` }} /></div><span className="faint">{Math.round(progress * 100)}%. Next time it starts straight away.</span></>
              : <span className="faint">Usually 10 to 40 seconds, all on your computer.</span>}
            <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => { abort.current?.abort(); setPhase('idle') }}>Cancel</button>
          </div>
        )}

        {phase === 'done' && result && (
          <div className="stack" style={{ gap: 12 }}>
            <div className="row" style={{ gap: 8 }}><Check color="var(--success)" /><b>{result.mcqs.length} questions and {result.cards.length} flashcards ready</b></div>
            <ol className="aigame-list">
              {result.mcqs.slice(0, 4).map((q, i) => <li key={i}><b>{q.prompt}</b><span className="faint">{q.options[q.correct_index]}</span></li>)}
              {result.mcqs.length > 4 && <li className="faint">and {result.mcqs.length - 4} more</li>}
            </ol>
            <div className="row wrap" style={{ gap: 8 }}>
              <QuickzyButton title={title} subject={subject} id={id} cards={result.cards} questions={result.mcqs.map(q => ({ ...q, kind: 'mcq' }))} label="Play in Quickzy" />
              <button className="btn ghost" onClick={run}>Make different questions</button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
