import { useEffect, useMemo, useRef, useState } from 'react'
import { QuickzyButton } from './QuickzyButton'
import { Wand2, X, Check, Layers, ListChecks, Lightbulb, Cpu, Download, Loader2, MonitorSmartphone } from 'lucide-react'
import { extractPairs, makeMcqs, type Pair } from '../lib/autogen'
import { aiStatus, generateFromNotes, type AiStatus } from '../lib/localai'

export type GenMcq = { prompt: string; options: string[]; correct_index: number; explanation: string }

const EXAMPLE = `## Key words
- **Photosynthesis**: how plants make glucose using light energy
- **Chlorophyll**: the green pigment that absorbs light
- **Stomata**: tiny holes in leaves that let gases in and out
- **Respiration**: releasing energy from glucose in every cell
- **Mitochondria**: where aerobic respiration happens`

type Props = {
  body: string; mode: 'cards' | 'questions'; haveFronts: string[]; havePrompts: string[]
  onAddCards: (p: Pair[]) => void; onAddQuestions: (q: GenMcq[]) => void
  /** If given, AI results are added in one go (cards and questions together). */
  onAddAll?: (p: Pair[], q: GenMcq[]) => void
  onUseExample: (text: string) => void; onClose: () => void
}

/** Turns notes into flashcards and quiz questions: an instant key-word finder, or free on-device AI. */
export function NotesMagic(props: Props) {
  const { body, mode, haveFronts, havePrompts, onAddCards, onAddQuestions, onUseExample, onClose } = props
  const [method, setMethod] = useState<'keywords' | 'ai'>('keywords')
  const [tab, setTab] = useState(mode)
  const pairs = useMemo(() => extractPairs(body), [body])
  const newPairs = pairs.filter(p => !haveFronts.includes(p.term.trim().toLowerCase()))
  const mcqs = useMemo(() => makeMcqs(pairs).filter(m => !havePrompts.includes(m.prompt)), [pairs, havePrompts])
  const [offCards, setOffCards] = useState<string[]>([])
  const [offQs, setOffQs] = useState<number[]>([])
  const pickedCards = newPairs.filter(p => !offCards.includes(p.term))
  const pickedQs = mcqs.filter((_, i) => !offQs.includes(i))

  return (
    <div className="modal-back" onMouseDown={onClose}>
      <div className="modal" onMouseDown={e => e.stopPropagation()} role="dialog" aria-label="Make study material from your notes">
        <div className="row between">
          <div className="row" style={{ gap: 12 }}>
            <div className="nm-icon"><Wand2 /></div>
            <div><h2 style={{ margin: 0 }}>Make flashcards and a quiz</h2><div className="faint">From what you wrote in your notes</div></div>
          </div>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close"><X /></button>
        </div>

        <div className="nm-methods" role="radiogroup" aria-label="How to make them">
          <button role="radio" aria-checked={method === 'keywords'} className={method === 'keywords' ? 'on' : ''} onClick={() => setMethod('keywords')}>
            <b>Key-word finder</b><span>Instant. Uses lines like "Word: meaning".</span>
          </button>
          <button role="radio" aria-checked={method === 'ai'} className={method === 'ai' ? 'on' : ''} onClick={() => setMethod('ai')}>
            <b>Free AI</b><span>Reads any notes. Runs on your computer.</span>
          </button>
        </div>

        {method === 'ai' ? <AiPane {...props} /> : (
          <>
            <div className="tabs" style={{ alignSelf: 'flex-start' }}>
              <button className={tab === 'cards' ? 'on' : ''} onClick={() => setTab('cards')}><Layers /> Flashcards ({newPairs.length})</button>
              <button className={tab === 'questions' ? 'on' : ''} onClick={() => setTab('questions')}><ListChecks /> Quiz questions ({mcqs.length})</button>
            </div>

            {pairs.length === 0 ? (
              <div className="stack nm-help">
                <div className="row" style={{ gap: 8 }}><Lightbulb color="var(--warn)" /><b>No key words found yet</b></div>
                <p className="muted" style={{ margin: 0 }}>Put each key word on its own line, then a colon, then what it means. A table with two columns works too. Or switch to <b>Free AI</b>, which can read any kind of notes.</p>
                <pre className="nm-example">{EXAMPLE}</pre>
                <div className="row wrap">
                  <button className="btn primary" onClick={() => onUseExample(EXAMPLE)}>Add this example to my notes</button>
                  <button className="btn" onClick={() => setMethod('ai')}>Try Free AI</button>
                </div>
              </div>
            ) : tab === 'cards' ? (
              newPairs.length === 0 ? <div className="empty" style={{ padding: 24 }}>All the key words in your notes are already flashcards.</div> : (
                <>
                  <div className="faint">Found {newPairs.length} key word{newPairs.length > 1 ? 's' : ''}. Untick any you don't want.</div>
                  <div className="nm-list">
                    {newPairs.map(p => {
                      const on = !offCards.includes(p.term)
                      return (
                        <label key={p.term} className={`nm-row ${on ? 'on' : ''}`}>
                          <input type="checkbox" checked={on} onChange={() => setOffCards(o => (on ? [...o, p.term] : o.filter(x => x !== p.term)))} />
                          <span className="nm-card"><b>{p.term}</b><span>{p.def}</span></span>
                        </label>
                      )
                    })}
                  </div>
                  <button className="btn primary lg" disabled={!pickedCards.length} onClick={() => { onAddCards(pickedCards); onClose() }}><Check /> Add {pickedCards.length} flashcard{pickedCards.length === 1 ? '' : 's'}</button>
                </>
              )
            ) : pairs.length < 4 ? (
              <div className="stack nm-help">
                <b>Quiz questions need at least 4 key words</b>
                <p className="muted" style={{ margin: 0 }}>Each question uses your other key words as the wrong answers. You have {pairs.length}. Add {4 - pairs.length} more line{4 - pairs.length === 1 ? '' : 's'} like <code>Word: meaning</code>, or use Free AI.</p>
              </div>
            ) : mcqs.length === 0 ? <div className="empty" style={{ padding: 24 }}>These questions are already in your quiz.</div> : (
              <>
                <div className="faint">Made {mcqs.length} question{mcqs.length > 1 ? 's' : ''}. The wrong answers come from similar key words. Untick any you don't want.</div>
                <div className="nm-list">
                  {mcqs.map((m, i) => {
                    const on = !offQs.includes(i)
                    return (
                      <label key={i} className={`nm-row ${on ? 'on' : ''}`}>
                        <input type="checkbox" checked={on} onChange={() => setOffQs(o => (on ? [...o, i] : o.filter(x => x !== i)))} />
                        <span className="nm-card">
                          <span>{m.prompt.replace('Which term matches this description?\n\n> ', 'Which key word means: ')}</span>
                          <span className="nm-opts">{m.options.map((o, k) => <span key={k} className={`chip ${k === m.correct_index ? 'success' : ''}`}>{k === m.correct_index && <Check />}{o}</span>)}</span>
                        </span>
                      </label>
                    )
                  })}
                </div>
                <button className="btn primary lg" disabled={!pickedQs.length} onClick={() => { onAddQuestions(pickedQs); onClose() }}><Check /> Add {pickedQs.length} question{pickedQs.length === 1 ? '' : 's'}</button>
              </>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function AiPane({ body, onAddCards, onAddQuestions, onAddAll, onClose }: Props) {
  const [status, setStatus] = useState<AiStatus | 'checking'>('checking')
  const [phase, setPhase] = useState<'idle' | 'downloading' | 'thinking' | 'done' | 'error'>('idle')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ cards: Pair[]; mcqs: GenMcq[] } | null>(null)
  const [offC, setOffC] = useState<number[]>([])
  const [offQ, setOffQ] = useState<number[]>([])
  const abort = useRef<AbortController | null>(null)

  useEffect(() => { aiStatus().then(setStatus) }, [])
  useEffect(() => () => abort.current?.abort(), [])

  async function run() {
    if (body.trim().length < 40) { setError('Write a little more first. The AI needs a few sentences to work with.'); setPhase('error'); return }
    abort.current = new AbortController()
    setError(''); setResult(null); setOffC([]); setOffQ([])
    setPhase(status === 'ready' ? 'thinking' : 'downloading')
    try {
      const r = await generateFromNotes(body, p => { setProgress(p); if (p >= 1) setPhase('thinking') }, abort.current.signal)
      if (!r.cards.length && !r.mcqs.length) throw new Error('The AI could not find enough in these notes. Try adding more detail.')
      setResult(r); setPhase('done'); setStatus('ready')
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
      setError((e as Error).message || 'Something went wrong. Please try again.'); setPhase('error')
    }
  }

  if (status === 'checking') return <div className="nm-help row" style={{ gap: 10 }}><Loader2 className="spin" /> Checking whether this device can run the free AI</div>
  if (status === 'unsupported' || status === 'unavailable') return (
    <div className="stack nm-help">
      <div className="row" style={{ gap: 8 }}><MonitorSmartphone /><b>This device can't run the free AI</b></div>
      <p className="muted" style={{ margin: 0 }}>The free AI runs on your own computer, so it needs <b>Chrome or Edge on a laptop or desktop</b> (Windows, Mac, Linux or Chromebook Plus) with a fairly powerful graphics card and at least 16 GB of memory. Phones and tablets can't run it yet.</p>
      <p className="muted" style={{ margin: 0 }}>You can still use the <b>Key-word finder</b> on any device, and it's instant.</p>
    </div>
  )

  if (phase === 'downloading' || phase === 'thinking') return (
    <div className="stack nm-help" aria-live="polite">
      <div className="row" style={{ gap: 10 }}><Loader2 className="spin" /><b>{phase === 'downloading' ? 'Downloading the free AI (only the first time)' : 'Reading your notes and writing questions'}</b></div>
      {phase === 'downloading'
        ? <><div className="progress"><div style={{ width: `${Math.round(progress * 100)}%` }} /></div><span className="faint">{Math.round(progress * 100)}%. You can keep this open; next time it starts instantly.</span></>
        : <span className="faint">This usually takes 10 to 40 seconds and happens entirely on your computer.</span>}
      <button className="btn ghost sm" style={{ alignSelf: 'flex-start' }} onClick={() => { abort.current?.abort(); setPhase('idle') }}>Cancel</button>
    </div>
  )

  if (phase === 'done' && result) {
    const cards = result.cards.filter((_, i) => !offC.includes(i))
    const qs = result.mcqs.filter((_, i) => !offQ.includes(i))
    const add = () => {
      if (onAddAll) onAddAll(cards, qs)
      else { if (cards.length) onAddCards(cards); if (qs.length) onAddQuestions(qs) }
      onClose()
    }
    return (
      <>
        <div className="faint">Check them before adding. AI can make mistakes, so untick anything that's wrong.</div>
        <div className="nm-list">
          {result.cards.length > 0 && <div className="eyebrow">Flashcards</div>}
          {result.cards.map((c, i) => {
            const on = !offC.includes(i)
            return (
              <label key={'c' + i} className={`nm-row ${on ? 'on' : ''}`}>
                <input type="checkbox" checked={on} onChange={() => setOffC(o => (on ? [...o, i] : o.filter(x => x !== i)))} />
                <span className="nm-card"><b>{c.term}</b><span>{c.def}</span></span>
              </label>
            )
          })}
          {result.mcqs.length > 0 && <div className="eyebrow" style={{ marginTop: 6 }}>Quiz questions</div>}
          {result.mcqs.map((m, i) => {
            const on = !offQ.includes(i)
            return (
              <label key={'q' + i} className={`nm-row ${on ? 'on' : ''}`}>
                <input type="checkbox" checked={on} onChange={() => setOffQ(o => (on ? [...o, i] : o.filter(x => x !== i)))} />
                <span className="nm-card"><span>{m.prompt}</span>
                  <span className="nm-opts">{m.options.map((o, k) => <span key={k} className={`chip ${k === m.correct_index ? 'success' : ''}`}>{k === m.correct_index && <Check />}{o}</span>)}</span>
                </span>
              </label>
            )
          })}
        </div>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn primary lg" disabled={!cards.length && !qs.length} onClick={add}>
            <Check /> Add {cards.length} flashcard{cards.length === 1 ? '' : 's'} and {qs.length} question{qs.length === 1 ? '' : 's'}
          </button>
          <QuickzyButton title="My notes" cards={cards} questions={qs.map(q => ({ ...q, kind: 'mcq' }))} />
          <button className="btn" onClick={run}>Try again</button>
        </div>
      </>
    )
  }

  return (
    <div className="stack nm-help">
      <div className="row" style={{ gap: 8 }}><Cpu /><b>Free AI, on your computer</b></div>
      <p className="muted" style={{ margin: 0 }}>It reads your notes and writes flashcards and multiple-choice questions. Nothing is sent anywhere and it never costs anything.
        {status === 'needs-download' && ' The first time, your browser downloads the AI once (a few gigabytes, best on Wi-Fi).'}</p>
      {phase === 'error' && <div className="auth-msg err" role="alert">{error}</div>}
      <button className="btn primary" style={{ alignSelf: 'flex-start' }} onClick={run}>
        {status === 'needs-download' ? <><Download /> Download and make them</> : <><Wand2 /> Make them now</>}
      </button>
    </div>
  )
}
