import { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, XCircle, ArrowRight, RotateCcw, PenLine, GraduationCap, Brain, Clock, AlertTriangle, Dice5, Flame, Scissors, Target } from 'lucide-react'
import type { Question } from '../lib/types'
import { gradeWritten } from '../lib/grading'
import { confetti, haptic, shuffle } from '../lib/fx'
import { Markdown } from './Markdown'

export type QuizMode = 'practice' | 'exam'
export type QuizResult = { score: number; total: number; wrong: string[]; missed: string[]; confidentWrong: string[]; seconds: number; mode: QuizMode }
type Conf = 'sure' | 'think' | 'guess'
type Answer = { qid: string; correct: boolean; conf: Conf | null; picked: number | null; written?: string; fifty?: boolean }
/** A question as shown: options shuffled, with the correct answer's new position. */
type Shown = Question & { order: number[]; correct: number }

function prepare(qs: Question[], shuffleQuestions: boolean): Shown[] {
  return (shuffleQuestions ? shuffle(qs) : qs).map(q => {
    if (q.kind !== 'mcq') return { ...q, order: [], correct: -1 }
    const order = shuffle(q.options.map((_, i) => i))
    return { ...q, order, correct: order.indexOf(q.correct_index ?? 0) }
  })
}

function ScoreRing({ pct }: { pct: number }) {
  const C = 2 * Math.PI * 52
  const [v, setV] = useState(0)
  useEffect(() => { const t = requestAnimationFrame(() => setV(pct)); return () => cancelAnimationFrame(t) }, [pct])
  const color = pct >= 80 ? 'var(--success)' : pct >= 50 ? 'var(--amber)' : 'var(--coral)'
  return (
    <div className="score-ring">
      <svg width="132" height="132" viewBox="0 0 132 132">
        <circle cx="66" cy="66" r="52" stroke="var(--surface-2)" strokeWidth="12" fill="none" />
        <circle cx="66" cy="66" r="52" stroke={color} strokeWidth="12" fill="none" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - v / 100)} transform="rotate(-90 66 66)" />
      </svg>
      <div><b>{pct}%</b></div>
    </div>
  )
}

export function Quiz({ questions, onDone, allowExam = true, startMode }: { questions: Question[]; onDone?: (r: QuizResult) => void; allowExam?: boolean; startMode?: QuizMode }) {
  const [mode, setMode] = useState<QuizMode | null>(startMode ?? (allowExam ? null : 'practice'))
  const [pool, setPool] = useState<Question[]>(questions)
  const [round, setRound] = useState(0)
  const qs = useMemo(() => prepare(pool, mode === 'exam'), [pool, mode, round])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [conf, setConf] = useState<Conf | null>(null)
  const [hidden, setHidden] = useState<number[]>([])
  const [written, setWritten] = useState('')
  const [checked, setChecked] = useState<ReturnType<typeof gradeWritten> | null>(null)
  const [selfOk, setSelfOk] = useState<boolean | null>(null)
  const [answers, setAnswers] = useState<Answer[]>([])
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)
  const [done, setDone] = useState(false)
  const started = useRef(Date.now())
  const [now, setNow] = useState(Date.now())
  const limit = qs.length * 75 * 1000

  useEffect(() => { if (mode) started.current = Date.now() }, [mode, round])
  useEffect(() => {
    if (mode !== 'exam' || done) return
    const t = setInterval(() => setNow(Date.now()), 500)
    return () => clearInterval(t)
  }, [mode, done])
  useEffect(() => { if (mode === 'exam' && !done && now - started.current > limit) finish(answers) })

  const q = qs[i]
  const fifty = hidden.length > 0
  const revealed = mode === 'practice' && (q?.kind === 'mcq' ? conf !== null : selfOk !== null)
  const canNext = mode === 'exam' ? (q?.kind === 'mcq' ? picked !== null : written.trim().length > 0) : revealed

  // feedback the moment an answer is revealed in practice mode
  useEffect(() => {
    if (!revealed || !q || q.kind !== 'mcq') return
    if (picked === q.correct) haptic.right(); else haptic.wrong()
  }, [revealed]) // eslint-disable-line react-hooks/exhaustive-deps

  function finish(all: Answer[]) {
    if (done) return
    const ans = qs.map(x => all.find(a => a.qid === x.id) ?? { qid: x.id, correct: false, conf: null, picked: null })
    setAnswers(ans); setDone(true)
    const score = ans.filter(a => a.correct).length
    // a correct guess (or a 50/50 rescue) is not secure knowledge, so it goes back into revision
    const missed = ans.filter(a => !a.correct || a.conf === 'guess' || a.fifty).map(a => a.qid)
    const confidentWrong = ans.filter(a => !a.correct && a.conf === 'sure').map(a => a.qid)
    if (qs.length && score / qs.length >= .8) setTimeout(() => confetti(), 250)
    onDone?.({ score, total: qs.length, wrong: ans.filter(a => !a.correct).map(a => a.qid), missed, confidentWrong, seconds: Math.round((Date.now() - started.current) / 1000), mode: mode! })
  }

  function next() {
    let a: Answer
    if (q.kind === 'mcq') a = { qid: q.id, correct: picked === q.correct, conf: mode === 'exam' ? null : conf, picked: picked === null ? null : q.order[picked], fifty }
    else if (mode === 'exam') { const g = gradeWritten(written, q.model_answer, q.keywords); a = { qid: q.id, correct: g.score >= .6, conf: null, picked: null, written } }
    else a = { qid: q.id, correct: !!selfOk, conf: null, picked: null, written }
    const s = a.correct ? streak + 1 : 0
    setStreak(s); setBest(b => Math.max(b, s))
    const all = [...answers, a]
    setAnswers(all)
    if (i + 1 >= qs.length) finish(all)
    else { setI(i + 1); setPicked(null); setConf(null); setHidden([]); setWritten(''); setChecked(null); setSelfOk(null) }
  }

  function reset(newPool: Question[], keepMode: boolean) {
    setPool(newPool); setRound(r => r + 1)
    setI(0); setPicked(null); setConf(null); setHidden([]); setWritten(''); setChecked(null); setSelfOk(null)
    setAnswers([]); setStreak(0); setBest(0); setDone(false)
    if (!keepMode) setMode(allowExam ? null : 'practice')
  }

  function useFifty() {
    if (!q || q.kind !== 'mcq' || fifty || picked !== null) return
    const wrong = q.order.map((_, k) => k).filter(k => k !== q.correct)
    setHidden(shuffle(wrong).slice(0, Math.max(0, Math.min(2, wrong.length - 1))))
    haptic.tap()
  }

  // keyboard: 1–6 pick, S/T/G confidence, Enter next, H = 50/50
  useEffect(() => {
    if (!mode || done || !q) return
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName
      if (tag === 'TEXTAREA' || tag === 'INPUT') return
      if (q.kind === 'mcq' && !revealed && conf === null && /^[1-6]$/.test(e.key)) { const k = +e.key - 1; if (k < q.options.length && !hidden.includes(k)) setPicked(k) }
      if (mode === 'practice' && q.kind === 'mcq' && picked !== null && conf === null) {
        const m = ({ s: 'sure', t: 'think', g: 'guess' } as Record<string, Conf>)[e.key.toLowerCase()]
        if (m) setConf(m)
      }
      if (e.key.toLowerCase() === 'h' && mode === 'practice') useFifty()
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
        <span className="muted">Instant feedback, explanations, a 50/50 helper and streaks. Say how sure you are and we'll catch misconceptions.</span>
        <span className="faint">{questions.length} questions, no time limit</span>
      </button>
      <button className="mode-card" onClick={() => setMode('exam')}>
        <div className="mc-icon" style={{ background: 'var(--warn-soft)', color: 'var(--warn)' }}><GraduationCap /></div><h3 style={{ margin: 0 }}>Exam mode</h3>
        <span className="muted">Shuffled, timed, no hints, just like the real thing. Full review at the end.</span>
        <span className="faint">{questions.length} questions in {Math.ceil(questions.length * 75 / 60)} min</span>
      </button>
    </div>
  )

  if (done) {
    const score = answers.filter(a => a.correct).length
    const pct = Math.round(score / qs.length * 100)
    const mis = answers.filter(a => !a.correct && a.conf === 'sure').length
    const lucky = answers.filter(a => a.correct && (a.conf === 'guess' || a.fifty)).length
    const secs = Math.round((Date.now() - started.current) / 1000)
    const wrongQs = qs.filter((_, k) => !answers[k]?.correct)
    return (
      <div className="stack">
        <div className="card stack result-card" style={{ alignItems: 'center', textAlign: 'center', padding: 30 }}>
          <div className="eyebrow">{mode === 'exam' ? 'Exam result' : 'Practice result'}</div>
          <ScoreRing pct={pct} />
          <h2 style={{ margin: 0 }}>{pct === 100 ? 'Perfect. You really own this.' : pct >= 80 ? 'Excellent work!' : pct >= 60 ? 'Solid. A few gaps to close.' : 'Good start. Now we know exactly what to fix.'}</h2>
          <div className="row wrap" style={{ justifyContent: 'center' }}>
            <span className="chip success"><CheckCircle2 /> {score}/{qs.length} correct</span>
            <span className="chip"><Clock /> {Math.floor(secs / 60)}m {secs % 60}s</span>
            {best >= 3 && <span className="chip warn"><Flame /> best streak {best}</span>}
            {mis > 0 && <span className="chip danger"><AlertTriangle /> {mis} misconception{mis > 1 ? 's' : ''}</span>}
            {lucky > 0 && <span className="chip warn"><Dice5 /> {lucky} lucky</span>}
          </div>
          {(mis > 0 || lucky > 0) && <p className="muted" style={{ maxWidth: 540, margin: 0 }}>
            {mis > 0 && 'Misconceptions (sure but wrong) go to the top of your plan. '}
            {lucky > 0 && 'Lucky guesses and 50/50 rescues come back in your Revision Mix until they stick.'}
          </p>}
          <div className="row wrap" style={{ justifyContent: 'center' }}>
            {wrongQs.length > 0 && wrongQs.length < qs.length && <button className="btn primary" onClick={() => reset(wrongQs, true)}><Target /> Retry my {wrongQs.length} mistake{wrongQs.length > 1 ? 's' : ''}</button>}
            <button className={`btn ${wrongQs.length === 0 || wrongQs.length === qs.length ? 'primary' : ''}`} onClick={() => reset(questions, false)}><RotateCcw /> Start again</button>
          </div>
        </div>

        <h2 style={{ marginTop: 6 }}>Review</h2>
        {qs.map((x, k) => {
          const a = answers[k]
          const status = a?.correct ? (a.conf === 'guess' || a.fifty ? 'lucky' : 'right') : a?.conf === 'sure' ? 'mis' : 'wrong'
          return (
            <details key={x.id + k} className={`review-item rv-${status}`} open={!a?.correct}>
              <summary>
                <span className="review-n">{k + 1}</span>
                <span className="review-q">{x.prompt.replace(/[*_$`>#]/g, '').slice(0, 110)}</span>
                {status === 'right' && <CheckCircle2 color="var(--success)" />}
                {status === 'lucky' && <Dice5 color="var(--warn)" />}
                {status === 'wrong' && <XCircle color="var(--danger)" />}
                {status === 'mis' && <AlertTriangle color="var(--danger)" />}
              </summary>
              <div className="stack" style={{ gap: 8, paddingTop: 10 }}>
                <Markdown>{x.prompt}</Markdown>
                {x.kind === 'mcq' ? (
                  <div className="review-answers">
                    {a?.picked != null && a.picked !== x.correct_index && <div className="ra wrong"><XCircle size={16} /> Your answer: <Markdown>{x.options[a.picked]}</Markdown></div>}
                    <div className="ra right"><CheckCircle2 size={16} /> Correct: <Markdown>{x.options[x.correct_index ?? 0]}</Markdown></div>
                  </div>
                ) : (
                  <div className="ra right"><CheckCircle2 size={16} /> Model answer: {x.model_answer}</div>
                )}
                {x.explanation && <div className="muted"><Markdown>{x.explanation}</Markdown></div>}
              </div>
            </details>
          )
        })}
      </div>
    )
  }

  const left = Math.max(0, limit - (now - started.current))
  return (
    <div className="stack quiz">
      <div className="row between wrap">
        <span className="faint">Question {i + 1} of {qs.length}</span>
        <div className="row" style={{ gap: 6 }}>
          {mode === 'practice' && streak >= 2 && <span className="chip warn streak-chip" key={streak}><Flame /> {streak} in a row</span>}
          {mode === 'exam' && <span className={`chip timer-chip ${left < 60000 ? 'danger' : 'warn'}`}><Clock /> {Math.floor(left / 60000)}:{String(Math.floor(left / 1000) % 60).padStart(2, '0')}</span>}
          <span className="chip">{q.kind === 'mcq' ? 'Multiple choice' : 'Explain it back'}</span>
        </div>
      </div>

      <div className="q-dots" aria-hidden>
        {qs.map((x, k) => {
          const a = answers[k]
          const cls = k === i ? 'cur' : !a ? '' : mode === 'exam' ? 'done' : a.correct ? (a.conf === 'guess' || a.fifty ? 'lucky' : 'right') : 'wrong'
          return <i key={x.id + k} className={cls} />
        })}
      </div>

      <div className="card q-card" key={q.id + i}><Markdown>{q.prompt}</Markdown></div>

      {q.kind === 'mcq' ? (
        <div className="stack" style={{ gap: 10 }}>
          {q.order.map((orig, k) => {
            if (hidden.includes(k)) return <div key={k} className="opt opt-gone" aria-hidden><span className="letter">{k + 1}</span><span style={{ flex: 1 }}><Markdown>{q.options[orig]}</Markdown></span></div>
            const cls = revealed ? (k === q.correct ? 'correct' : k === picked ? 'wrong' : 'dim') : picked === k ? 'picked' : ''
            return (
              <button key={k} className={`opt ${cls}`} disabled={revealed || (mode === 'practice' && conf !== null)} onClick={() => { setPicked(k); haptic.tap() }} style={{ animationDelay: `${k * 45}ms` }}>
                <span className="letter">{k + 1}</span><span style={{ flex: 1 }}><Markdown>{q.options[orig]}</Markdown></span>
                {cls === 'correct' && <CheckCircle2 color="var(--success)" />}{cls === 'wrong' && <XCircle color="var(--danger)" />}
              </button>
            )
          })}
          {mode === 'practice' && !revealed && picked === null && q.options.length > 2 && (
            <button className="btn ghost sm fifty" disabled={fifty} onClick={useFifty}><Scissors /> {fifty ? '50/50 used' : '50/50: remove two wrong answers'} <span className="kbd">H</span></button>
          )}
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
          {revealed && picked === q.correct && <div className="feedback ok reveal"><CheckCircle2 /> {conf === 'guess' || fifty ? 'Correct, but we\'ll bring it back so it really sticks.' : streak >= 2 ? `Correct! That's ${streak + 1} in a row 🔥` : 'Correct!'}</div>}
          {revealed && picked !== q.correct && <div className="feedback bad reveal">{conf === 'sure' ? <><AlertTriangle /> Misconception spotted. It's now top of your plan.</> : <><XCircle /> Not quite. It's added to your Revision Mix.</>}</div>}
        </div>
      ) : (
        <div className="stack">
          <textarea className="input" rows={5} placeholder="Explain it in your own words…" value={written} disabled={!!checked} onChange={e => setWritten(e.target.value)} />
          {mode === 'practice' && (!checked ? (
            <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={written.trim().length < 3} onClick={() => setChecked(gradeWritten(written, q.model_answer, q.keywords))}>Check my explanation</button>
          ) : (
            <div className="card stack reveal" style={{ background: 'var(--surface-2)' }}>
              <div className="row between"><b>Key ideas covered</b><span className="chip primary">{Math.round(checked.score * 100)}%</span></div>
              <div className="progress"><div style={{ width: `${Math.round(checked.score * 100)}%` }} /></div>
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
      {canNext && <div className="row" style={{ justifyContent: 'flex-end' }}><span className="faint">Enter ↵</span><button className="btn primary" onClick={next}>{i + 1 >= qs.length ? 'See results' : 'Next'} <ArrowRight /></button></div>}
    </div>
  )
}
