import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Layers, NotebookPen, PenLine, Timer, BookOpen, Award, RotateCcw } from 'lucide-react'
import { extractPairs } from '../lib/autogen'
import { SubjectCover } from '../components/Art'
import { haptic } from '../lib/fx'

/* A real, tickable version of the Today list students get after signing up. */
const SAMPLE = [
  { id: 'a', icon: Layers, t: 'Review 12 flashcards', s: 'They are due today. Catch them before you forget.', xp: 36 },
  { id: 'b', icon: PenLine, t: 'Test yourself: Metals and their uses', s: 'Last score 54%. Aim for 80%.', xp: 70 },
  { id: 'c', icon: NotebookPen, t: 'Write one note in your own words', s: 'Three lines is enough.', xp: 5 },
  { id: 'd', icon: Timer, t: '25 minutes of focus', s: 'Phone away. The timer counts it.', xp: 50 },
]
function TodayDemo() {
  const [done, setDone] = useState<string[]>(['c'])
  const xp = SAMPLE.filter(t => done.includes(t.id)).reduce((s, t) => s + t.xp, 0)
  const all = done.length === SAMPLE.length
  const toggle = (id: string) => { haptic.tap(); setDone(d => d.includes(id) ? d.filter(x => x !== id) : [...d, id]) }
  return (
    <div className="ld-today">
      <div className="ld-today-head">
        <div><b>Today</b><span>Thursday</span></div>
        <div className="ld-xp"><b>{xp}</b><span>/ 161 XP</span></div>
      </div>
      <div className="ld-xpbar"><i style={{ width: `${xp / 161 * 100}%` }} /></div>
      <ol className="todo-list">
        {SAMPLE.map(t => (
          <li key={t.id} className={done.includes(t.id) ? 'done' : ''}>
            <button className="todo-check" onClick={() => toggle(t.id)} aria-label={`Tick: ${t.t}`} aria-pressed={done.includes(t.id)}>{done.includes(t.id) && <Check />}</button>
            <button className="todo-main" onClick={() => toggle(t.id)}>
              <span className="todo-title"><t.icon /> {t.t}</span>
              <span className="todo-sub">{t.s}</span>
            </button>
            <span className="todo-xp">+{t.xp}</span>
          </li>
        ))}
      </ol>
      <p className="ld-today-foot">{all ? 'All done. That is a good day of revision.' : 'Go on, tick one.'}</p>
    </div>
  )
}

function DemoQuestion() {
  const [picked, setPicked] = useState<number | null>(null)
  const [conf, setConf] = useState<string | null>(null)
  const opts = ['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen']
  const done = picked !== null && conf !== null
  return (
    <div className="ld-q">
      <b className="ld-q-prompt">Which gas do plants take in for photosynthesis?</b>
      <div className="ld-q-opts">
        {opts.map((o, i) => (
          <button key={o} disabled={done} onClick={() => setPicked(i)}
            className={`opt ${done ? (i === 1 ? 'correct' : i === picked ? 'wrong' : '') : picked === i ? 'picked' : ''}`}>
            <span className="letter">{String.fromCharCode(65 + i)}</span>{o}
          </button>
        ))}
      </div>
      {picked !== null && !conf && (
        <div className="ld-q-conf">
          <span>How sure are you?</span>
          {['Sure', 'Think so', 'Guessing'].map(c => <button key={c} className="btn sm" onClick={() => setConf(c)}>{c}</button>)}
        </div>
      )}
      {done && (
        <div className={`ld-q-res ${picked === 1 ? 'ok' : 'bad'}`}>
          <p>{picked === 1
            ? conf === 'Guessing' ? 'Right, but you guessed. Scientio counts that as not learned yet and asks you again in a couple of days.' : 'Right. That goes towards your Biology score.'
            : conf === 'Sure' ? 'Wrong, and you were sure. That is the most useful thing to find out before an exam, so it goes to the top of tomorrow\'s list.' : 'Not quite. It is the gas we breathe out: carbon dioxide. It goes into your Revision Mix.'}</p>
          <button className="btn sm ghost" onClick={() => { setPicked(null); setConf(null) }}><RotateCcw /> Again</button>
        </div>
      )}
    </div>
  )
}

const NOTES = `Mitochondria: where respiration happens in a cell
Chloroplast: where photosynthesis happens
Diffusion: particles spreading from high to low concentration
Enzyme: a protein that speeds up a reaction`
function NotesDemo() {
  const [text, setText] = useState(NOTES)
  const pairs = useMemo(() => extractPairs(text).slice(0, 6), [text])
  const [flip, setFlip] = useState<number | null>(null)
  return (
    <div className="ld-notes">
      <label className="ld-paper">
        <span className="ld-paper-title">My notes</span>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={6} spellCheck={false} aria-label="Type notes like word: meaning" />
      </label>
      <div className="ld-cards">
        <span className="ld-cards-title">{pairs.length ? `${pairs.length} flashcard${pairs.length > 1 ? 's' : ''}. Tap one.` : 'Write a line like  word: meaning'}</span>
        <div className="ld-cards-grid">
          {pairs.map((p, i) => (
            <button key={p.term + i} className={`ld-card ${flip === i ? 'on' : ''}`} onClick={() => setFlip(flip === i ? null : i)}>
              {flip === i ? <span>{p.def}</span> : <b>{p.term}</b>}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

const PATH = [
  { icon: BookOpen, t: 'Learn', d: 'Read the explanation. Highlight anything and keep it in your notes.' },
  { icon: NotebookPen, t: 'Notes', d: 'Write it in your own words. Your notes can become flashcards.' },
  { icon: PenLine, t: 'Practise', d: 'Questions with explanations. Say how sure you are each time.' },
  { icon: Layers, t: 'Flashcards', d: 'Cards come back just before you would forget them.' },
  { icon: Award, t: 'Mastered', d: '80% or more on the quiz and the cards. Then it stays fresh.' },
]
const SHELF = [
  { s: 'English', t: 'Lord of the Flies and discursive writing' },
  { s: 'Mathematics', t: 'Units 1, 2 and 5' },
  { s: 'Chemistry', t: 'Science: 8D, 8G and 8I' },
  { s: 'Languages', t: 'Spanish Module 1' },
  { s: 'Geography', t: 'Rocks, soils and OS maps' },
  { s: 'History', t: 'Titanic, Suffragettes and WW1' },
]

export default function Landing() {
  const [stage, setStage] = useState(2)
  return (
    <div className="ld">
      <section className="ld-hero">
        <div className="ld-hero-text">
          <h1>Know exactly what to revise tonight.</h1>
          <p>Scientio looks at your quiz results, flashcards and notes, and turns them into a short list for today. Do the list, tick it off, and watch your subjects go up.</p>
          <div className="ld-cta">
            <Link to="/signin?mode=signup" className="btn primary lg">Create a free account <ArrowRight /></Link>
            <Link to="/signin" className="btn lg ghost">I have an account</Link>
          </div>
          <p className="ld-small">Free, no card needed. Works on your phone and laptop. British, International and American courses.</p>
        </div>
        <TodayDemo />
      </section>

      <section className="ld-sec ld-split">
        <div>
          <h2>It asks how sure you are.</h2>
          <p>Getting a question right by guessing is not the same as knowing it. Being sure and still wrong is worse. Scientio asks after every answer, and plans around it.</p>
        </div>
        <DemoQuestion />
      </section>

      <section className="ld-sec">
        <h2>Every topic has five steps.</h2>
        <p className="ld-lead">You always know where you are with a topic and what to do next. Tap a step.</p>
        <div className="ld-path" role="tablist">
          {PATH.map((p, i) => (
            <button key={p.t} role="tab" aria-selected={stage === i} className={`ld-step ${i < stage ? 'past' : ''} ${i === stage ? 'on' : ''}`} onClick={() => setStage(i)}>
              <span className="ld-step-dot">{i < stage ? <Check /> : <p.icon />}</span>
              <b>{p.t}</b>
            </button>
          ))}
          <div className="ld-path-line"><i style={{ width: `${stage / (PATH.length - 1) * 100}%` }} /></div>
        </div>
        <p className="ld-step-text" key={stage}>{PATH[stage].d}</p>
      </section>

      <section className="ld-sec ld-split rev">
        <NotesDemo />
        <div>
          <h2>Your notes turn into flashcards.</h2>
          <p>Write a word, a colon and what it means. Scientio makes the cards and a quiz from them. Try changing the notes yourself.</p>
          <p className="ld-small">On a computer with Chrome, a free AI on your own device can also read messier notes. Nothing is sent anywhere.</p>
        </div>
      </section>

      <section className="ld-sec">
        <h2>Already on the shelf.</h2>
        <p className="ld-lead">Year 9 books, split into units, with explanations, questions and flashcards. Free to use.</p>
        <div className="ld-shelf">
          {SHELF.map(b => (
            <Link key={b.t} to="/signin?mode=signup" className="ld-book">
              <SubjectCover subject={b.s} height={150} radius={6} />
              <span>{b.t}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="ld-end">
        <h2>Start with one topic tonight.</h2>
        <Link to="/signin?mode=signup" className="btn primary lg">Create a free account <ArrowRight /></Link>
      </section>
    </div>
  )
}
