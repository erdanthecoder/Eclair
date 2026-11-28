import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, PenLine, GraduationCap, Brain, Clock, AlertTriangle, Dice5 } from 'lucide-react'
import type { Question } from '../lib/types'
import { gradeWritten } from '../lib/grading'
import { Markdown } from './Markdown'

export type QuizMode = 'practice' | 'exam'
export type QuizResult = { score: number; total: number; wrong: string[]; missed: string[]; confidentWrong: string[]; seconds: number; mode: QuizMode }
type Conf = 'sure' | 'think' | 'guess'
type Answer = { qid: string; correct: boolean; conf: Conf | null; picked: number | null; written?: string }

function shuffle<T>(a: T[]) { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

export function Quiz({ questions, onDone, allowExam = true, startMode }: { questions: Question[]; onDone?: (r: QuizResult) => void; allowExam?: boolean; startMode?: QuizMode }) {
  const [mode, setMode] = useState<QuizMode | null>(startMode ?? (allowExam ? null : 'practice'))
  const qs = useMemo(() => (mode === 'exam' ? shuffle(questions) : questions), [questions, mode])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [conf, setConf] = useState<Conf | null>(null)
  const [written, setWritten] = useState('')
  const [checked, setChecked] = useState<ReturnType<typeof gradeWritten> | null>(null)
  const [selfOk, setSelfOk] = useState<boolean | null>(null)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [done, setDone] = useState(false)
  const started = useRef(Date.now())
  const [now, setNow] = useState(Date.now())
  const limit = qs.length * 75 * 1000

  useEffect(() => { if (mode) started.current = Date.now() }, [mode])
  useEffect(() => {
    if (mode !== 'exam' || done) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [mode, done])
  useEffect(() => { if (mode === 'exam' && !done && now - started.current > limit) finish(answers) })

  const q = qs[i]
  const revealed = mode === 'practice' && (q?.kind === 'mcq' ? conf !== null : selfOk !== null)
  const canNext = mode === 'exam' ? (q?.kind === 'mcq' ? picked !== null : written.trim().length > 0) : revealed

  function finish(all: Answer[]) {
    if (done) return
    const ans = qs.map(x => all.find(a => a.qid === x.id) ?? { qid: x.id, correct: false, conf: null, picked: null })
    setAnswers(ans); setDone(true)
    const score = ans.filter(a => a.correct).length
    // smart: a correct guess is not knowledge, so it goes back into revision too
    const missed = ans.filter(a => !a.correct || a.conf === 'guess').map(a => a.qid)
    const confidentWrong = ans.filter(a => !a.correct && a.conf === 'sure').map(a => a.qid)
    onDone?.({ score, total: qs.length, wrong: ans.filter(a => !a.correct).map(a => a.qid), missed, confidentWrong, seconds: Math.round((Date.now() - started.current) / 1000), mode: mode! })
  }

  function next() {
    let a: Answer
    if (q.kind === 'mcq') a = { qid: q.id, correct: picked === q.correct_index, conf: mode === 'exam' ? null : conf, picked }
    else if (mode === 'exam') { const g = gradeWritten(written, q.model_answer, q.keywords); a = { qid: q.id, correct: g.score >= .6, conf: null, picked: null, written } }
    else a = { qid: q.id, correct: !!selfOk, conf: null, picked: null, written }
    const all = [...answers, a]
    setAnswers(all)
    if (i + 1 >= qs.length) finish(all)
    else { setI(i + 1); setPicked(null); setConf(null); setWritten(''); setChecked(null); setSelfOk(null) }
  }
  function restart() { setI(0); setPicked(null); setConf(null); setWritten(''); setChecked(null); setSelfOk(null); setAnswers([]); setDone(false); setMode(allowExam ? null : 'practice') }

  // keyboard: 1–6 pick, S/T/G confidence, Enter next
  useEffect(() => {
    if (!mode || done || !q) return
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'TEXTAREA' || (e.target as HTMLElement)?.tagName === 'INPUT') return
      if (q.kind === 'mcq' && !revealed && /^[1-6]$/.test(e.key)) { const k = +e.key - 1; if (k < q.options.length && conf === null) setPicked(k) }
      if (mode === 'practice' && q.kind === 'mcq' && picked !== null && conf === null) {
        const m = { s: 'sure', t: 'think', g: 'guess' }[e.key.toLowerCase()] as Conf | undefined
        if (m) setConf(m)
      }
      if (e.key === 'Enter' && canNext) { e.preventDefault(); next() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  if (questions.length === 0) return <div className="empty"><PenLine /><div>No questions in this resource yet.</div></div>

  if (!mode) return (
    <div className="mode-pick">
      <button className="mode-card" onClick={() => setMode('practice')}>
        <div className="mc-icon"><Brain /></div><h3 style={{ margin: 0 }}>Practice mode</h3>
        <span className="muted">Instant feedback and explanations. Say how sure you are, and we'll catch misconceptions and lucky guesses.</span>
        <span className="faint">{questions.length} questions · no time limit</span>
      </button>
      <button className="mode-card" onClick={() => setMode('exam')}>
        <div className="mc-icon" style={{ background: 'var(--warn-soft)', color: 'var(--warn)' }}><GraduationCap /></div><h3 style={{ margin: 0 }}>Exam mode</h3>
        <span className="muted">Shuffled, timed, no hints. Just like the real thing. Full review at the end.</span>
        <span className="faint">{questions.length} questions · {Math.ceil(questions.length * 75 / 60)} min</span>
      </button>
    </div>
  )

  if (done) {
    const score = answers.filter(a => a.correct).length
    const pct = Math.round(score / qs.length * 100)
    const mis = answers.filter(a => !a.correct && a.conf === 'sure').length
    const lucky = answers.filter(a => a.correct && a.conf === 'guess').length
    const secs = Math.round((Date.now() - started.current) / 1000)
    return (
      <div className="stack">
        <div className="card stack" style={{ textAlign: 'center', alignItems: 'center', padding: 32 }}>
          <div className="eyebrow">{mode === 'exam' ? 'Exam result' : 'Practice result'}</div>
          <div style={{ font: '800 3.6rem/1 var(--font-display)', letterSpacing: '-.04em' }}><span className="hl">{pct}%</span></div>
          <h2>{pct >= 85 ? 'You really understand this.' : pct >= 60 ? 'Solid. A few gaps to close.' : 'Good. Now we know exactly what to fix.'}</h2>
          <div className="row wrap" style={{ justifyContent: 'center' }}>
            <span className="chip">{score}/{qs.length} correct</span>
            <span className="chip"><Clock /> {Math.floor(secs / 60)}m {secs % 60}s</span>
            {mis > 0 && <span className="chip danger"><AlertTriangle /> {mis} misconception{mis > 1 ? 's' : ''}</span>}
            {lucky > 0 && <span className="chip warn"><Dice5 /> {lucky} lucky guess{lucky > 1 ? 'es' : ''}</span>}
          </div>
          {(mis > 0 || lucky > 0) && <p className="muted" style={{ maxWidth: 520, margin: 0 }}>
            {mis > 0 && 'Misconceptions are answers you were sure about but got wrong. They go to the top of your plan. '}
            {lucky > 0 && 'Lucky guesses were right, but you were not sure, so they come back in your Revision Mix.'}
          </p>}
          <button className="btn primary" onClick={restart}><RotateCcw /> Try again</button>
        </div>
        {mode === 'exam' && (
          <div className="stack" style={{ gap: 10 }}>
            <h2>Review</h2>
            {qs.map((x, k) => {
              const a = answers[k]
              return (
                <div key={x.id} className="card stack" style={{ gap: 8, borderLeft: `4px solid ${a?.correct ? 'var(--success)' : 'var(--danger)'}` }}>
                  <div className="row between"><b>Q{k + 1}</b>{a?.correct ? <span className="chip success"><CheckCircle2 /> Correct</span> : <span className="chip danger"><XCircle /> Incorrect</span>}</div>
                  <Markdown>{x.prompt}</Markdown>
                  {x.kind === 'mcq'
                    ? <div className="faint">Your answer: <b>{a?.picked != null ? x.options[a.picked] : '—'}</b> · Correct: <b>{x.options[x.correct_index ?? 0]}</b></div>
                    : <div className="faint">Model answer: {x.model_answer}</div>}
                  {x.explanation && <div className="muted"><Markdown>{x.explanation}</Markdown></div>}
                </div>
              )
            })}
          </div>
        )}
      </div>
    )
  }

  const left = Math.max(0, limit - (now - started.current))
  return (
    <div className="stack">
      <div className="row between">
        <span className="faint">Question {i + 1} of {qs.length}</span>
        <div className="row" style={{ gap: 6 }}>
          {mode === 'exam' && <span className={`chip timer-chip ${left < 60000 ? 'danger' : 'warn'}`}><Clock /> {Math.floor(left / 60000)}:{String(Math.floor(left / 1000) % 60).padStart(2, '0')}</span>}
          <span className="chip">{q.kind === 'mcq' ? 'Multiple choice' : 'Explain it back'}</span>
        </div>
      </div>
      <div className="progress"><div style={{ width: `${(i / qs.length) * 100}%` }} /></div>
      <div className="card" key={q.id} style={{ animation: 'reveal .45s var(--ease)' }}><Markdown>{q.prompt}</Markdown></div>

      {q.kind === 'mcq' ? (
        <div className="stack" style={{ gap: 10 }}>
          {q.options.map((o, k) => {
            const cls = revealed ? (k === q.correct_index ? 'correct' : k === picked ? 'wrong' : '') : picked === k ? 'picked' : ''
            return (
              <button key={k} className={`opt ${cls}`} disabled={revealed} onClick={() => setPicked(k)}>
                <span className="letter">{k + 1}</span><span style={{ flex: 1 }}>{o}</span>
                {cls === 'correct' && <CheckCircle2 color="var(--success)" />}{cls === 'wrong' && <XCircle color="var(--danger)" />}
              </button>
            )
          })}
          {mode === 'practice' && picked !== null && conf === null && (
            <div className="stack reveal" style={{ gap: 8 }}>
              <div className="faint">How sure are you? This makes your revision smarter.</div>
              <div className="confidence">
                <button onClick={() => setConf('sure')}>Sure<small>press S</small></button>
                <button onClick={() => setConf('think')}>Think so<small>press T</small></button>
                <button onClick={() => setConf('guess')}>Guessing<small>press G</small></button>
              </div>
            </div>
          )}
          {revealed && conf === 'sure' && picked !== q.correct_index && <div className="chip danger" style={{ alignSelf: 'flex-start', padding: '6px 12px' }}><AlertTriangle /> Misconception spotted. It's now top of your plan.</div>}
          {revealed && conf === 'guess' && picked === q.correct_index && <div className="chip warn" style={{ alignSelf: 'flex-start', padding: '6px 12px' }}><Dice5 /> Lucky! We'll bring this back to make it stick.</div>}
        </div>
      ) : (
        <div className="stack">
          <textarea className="input" rows={5} placeholder="Explain it in your own words…" value={written} disabled={!!checked} onChange={e => setWritten(e.target.value)} />
          {mode === 'practice' && (!checked ? (
            <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={written.trim().length < 3} onClick={() => setChecked(gradeWritten(written, q.model_answer, q.keywords))}>Check my explanation</button>
          ) : (
            <div className="card stack reveal" style={{ background: 'var(--surface-2)' }}>
              <div className="row between"><b>Key ideas covered</b><span className="chip primary">{Math.round(checked.score * 100)}%</span></div>
              <div className="row wrap" style={{ gap: 6 }}>
                {checked.hit.map(k => <span key={k} className="chip success"><CheckCircle2 /> {k}</span>)}
                {checked.miss.map(k => <span key={k} className="chip danger"><XCircle /> {k}</span>)}
              </div>
              {q.model_answer && <><b>Model answer</b><Markdown>{q.model_answer}</Markdown></>}
              {selfOk === null && <div className="row wrap"><span className="muted">Be honest: did you get it?</span>
                <button className="btn sm" onClick={() => setSelfOk(true)}><CheckCircle2 /> Yes</button>
                <button className="btn sm danger" onClick={() => setSelfOk(false)}><XCircle /> Not yet</button></div>}
            </div>
          ))}
        </div>
      )}

      {revealed && q.explanation && <div className="card reveal" style={{ borderLeft: '4px solid var(--primary)' }}><b>Why</b><Markdown>{q.explanation}</Markdown></div>}
      {canNext && <div className="row" style={{ justifyContent: 'flex-end' }}><span className="faint">Enter ↵</span><button className="btn primary" onClick={next}>{i + 1 >= qs.length ? 'Finish' : 'Next'} <ArrowRight /></button></div>}
    </div>
  )
}
