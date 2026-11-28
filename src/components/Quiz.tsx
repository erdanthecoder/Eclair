import { useMemo, useState } from 'react'
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, PenLine } from 'lucide-react'
import type { Question } from '../lib/types'
import { gradeWritten } from '../lib/grading'
import { Markdown } from './Markdown'

export type QuizResult = { score: number; total: number; missed: string[] }

export function Quiz({ questions, onDone }: { questions: Question[]; onDone?: (r: QuizResult) => void }) {
  const qs = useMemo(() => questions, [questions])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [written, setWritten] = useState('')
  const [checked, setChecked] = useState<ReturnType<typeof gradeWritten> | null>(null)
  const [selfOk, setSelfOk] = useState<boolean | null>(null)
  const [score, setScore] = useState(0)
  const [missed, setMissed] = useState<string[]>([])
  const [done, setDone] = useState(false)

  if (qs.length === 0) return <div className="empty"><PenLine /><div>No questions in this resource yet.</div></div>

  const q = qs[i]
  const answered = q.kind === 'mcq' ? picked !== null : selfOk !== null

  function next() {
    const correct = q.kind === 'mcq' ? picked === q.correct_index : !!selfOk
    const s = score + (correct ? 1 : 0)
    const m = correct ? missed : [...missed, q.id]
    setScore(s); setMissed(m)
    if (i + 1 >= qs.length) { setDone(true); onDone?.({ score: s, total: qs.length, missed: m }) }
    else { setI(i + 1); setPicked(null); setWritten(''); setChecked(null); setSelfOk(null) }
  }
  function restart() { setI(0); setPicked(null); setWritten(''); setChecked(null); setSelfOk(null); setScore(0); setMissed([]); setDone(false) }

  if (done) {
    const pct = Math.round(score / qs.length * 100)
    return (
      <div className="card stack" style={{ textAlign: 'center', alignItems: 'center', padding: 32 }}>
        <div style={{ fontSize: '3rem', fontWeight: 800, letterSpacing: '-.03em' }}>{pct}%</div>
        <h2>{pct >= 80 ? 'Excellent — you really get this.' : pct >= 50 ? 'Good progress. Keep going.' : 'This is where learning happens.'}</h2>
        <p className="muted">{score} of {qs.length} correct. {missed.length > 0 && 'Questions you missed are added to your Revision Mix.'}</p>
        <button className="btn primary" onClick={restart}><RotateCcw /> Try again</button>
      </div>
    )
  }

  return (
    <div className="stack">
      <div className="row between"><span className="faint">Question {i + 1} of {qs.length}</span><span className="chip">{q.kind === 'mcq' ? 'Multiple choice' : 'Explain it back'}</span></div>
      <div className="progress"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div>
      <div className="card">
        <Markdown>{q.prompt}</Markdown>
      </div>

      {q.kind === 'mcq' ? (
        <div className="stack" style={{ gap: 10 }}>
          {q.options.map((o, k) => {
            const cls = picked === null ? '' : k === q.correct_index ? 'correct' : k === picked ? 'wrong' : ''
            return (
              <button key={k} className={`opt ${cls}`} disabled={picked !== null} onClick={() => setPicked(k)}>
                <span className="letter">{String.fromCharCode(65 + k)}</span><span style={{ flex: 1 }}>{o}</span>
                {cls === 'correct' && <CheckCircle2 color="var(--success)" />}{cls === 'wrong' && <XCircle color="var(--danger)" />}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="stack">
          <textarea className="input" rows={5} placeholder="Explain it in your own words…" value={written} disabled={!!checked} onChange={e => setWritten(e.target.value)} />
          {!checked ? (
            <button className="btn primary" disabled={written.trim().length < 3} onClick={() => setChecked(gradeWritten(written, q.model_answer, q.keywords))}>Check my explanation</button>
          ) : (
            <div className="card stack" style={{ background: 'var(--surface-2)' }}>
              <div className="row between"><b>Key ideas covered</b><span className="chip primary">{Math.round(checked.score * 100)}%</span></div>
              <div className="row wrap" style={{ gap: 6 }}>
                {checked.hit.map(k => <span key={k} className="chip success"><CheckCircle2 /> {k}</span>)}
                {checked.miss.map(k => <span key={k} className="chip danger"><XCircle /> {k}</span>)}
              </div>
              {q.model_answer && <><b>Model answer</b><Markdown>{q.model_answer}</Markdown></>}
              {selfOk === null && <div className="row wrap"><span className="muted">Be honest — did you get it?</span>
                <button className="btn sm" onClick={() => setSelfOk(true)}><CheckCircle2 /> Yes, I understood</button>
                <button className="btn sm danger" onClick={() => setSelfOk(false)}><XCircle /> Not yet</button></div>}
            </div>
          )}
        </div>
      )}

      {answered && q.explanation && <div className="card" style={{ borderLeft: '4px solid var(--primary)' }}><b>Why</b><Markdown>{q.explanation}</Markdown></div>}
      {answered && <div className="row" style={{ justifyContent: 'flex-end' }}><button className="btn primary" onClick={next}>{i + 1 >= qs.length ? 'Finish' : 'Next'} <ArrowRight /></button></div>}
    </div>
  )
}
