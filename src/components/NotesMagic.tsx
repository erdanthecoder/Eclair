import { useMemo, useState } from 'react'
import { Wand2, X, Check, Layers, ListChecks, Lightbulb } from 'lucide-react'
import { extractPairs, makeMcqs, type Pair } from '../lib/autogen'

export type GenMcq = { prompt: string; options: string[]; correct_index: number; explanation: string }

const EXAMPLE = `## Key words
- **Photosynthesis**: how plants make glucose using light energy
- **Chlorophyll**: the green pigment that absorbs light
- **Stomata**: tiny holes in leaves that let gases in and out
- **Respiration**: releasing energy from glucose in every cell
- **Mitochondria**: where aerobic respiration happens`

/** Turns the creator's notes into flashcards or quiz questions, showing a preview to choose from first. */
export function NotesMagic({ body, mode, haveFronts, havePrompts, onAddCards, onAddQuestions, onUseExample, onClose }: {
  body: string; mode: 'cards' | 'questions'; haveFronts: string[]; havePrompts: string[]
  onAddCards: (p: Pair[]) => void; onAddQuestions: (q: GenMcq[]) => void; onUseExample: (text: string) => void; onClose: () => void
}) {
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
          <div className="row" style={{ gap: 10 }}><div className="nm-icon"><Wand2 /></div><div><h2 style={{ margin: 0 }}>Make it from <em>my notes</em></h2><div className="faint">Scientio reads your explanation and finds key words with their meanings.</div></div></div>
          <button className="btn ghost sm" onClick={onClose} aria-label="Close"><X /></button>
        </div>

        <div className="tabs" style={{ alignSelf: 'flex-start' }}>
          <button className={tab === 'cards' ? 'on' : ''} onClick={() => setTab('cards')}><Layers /> Flashcards ({newPairs.length})</button>
          <button className={tab === 'questions' ? 'on' : ''} onClick={() => setTab('questions')}><ListChecks /> Quiz questions ({mcqs.length})</button>
        </div>

        {pairs.length === 0 ? (
          <div className="stack nm-help">
            <div className="row" style={{ gap: 8 }}><Lightbulb color="var(--amber)" /><b>No key words found yet. Here's how it works:</b></div>
            <p className="muted" style={{ margin: 0 }}>In the <b>Explanation</b> box, write each key word on its own line, then a colon, then what it means. You can also use a table with two columns.</p>
            <pre className="nm-example">{EXAMPLE}</pre>
            <div className="row wrap">
              <button className="btn primary" onClick={() => { onUseExample(EXAMPLE); }}>Add this example to my notes</button>
              <button className="btn" onClick={onClose}>I'll write my own</button>
            </div>
          </div>
        ) : tab === 'cards' ? (
          newPairs.length === 0 ? <div className="empty" style={{ padding: 24 }}>All the key words in your notes are already flashcards. 👍</div> : (
            <>
              <div className="faint">Found <b>{newPairs.length}</b> key word{newPairs.length > 1 ? 's' : ''}. Untick any you don't want.</div>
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
            <p className="muted" style={{ margin: 0 }}>Each question uses the other key words as the wrong answers, so it needs at least 4. You have <b>{pairs.length}</b>. Add {4 - pairs.length} more line{4 - pairs.length === 1 ? '' : 's'} like <code>Word: meaning</code>.</p>
          </div>
        ) : mcqs.length === 0 ? <div className="empty" style={{ padding: 24 }}>These questions are already in your quiz. 👍</div> : (
          <>
            <div className="faint">Made <b>{mcqs.length}</b> multiple-choice question{mcqs.length > 1 ? 's' : ''}. The wrong answers are chosen from similar key words, so they're realistic. Untick any you don't want.</div>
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
      </div>
    </div>
  )
}
