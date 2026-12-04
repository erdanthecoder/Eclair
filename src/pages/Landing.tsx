import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, BadgeCheck, Brain, CalendarClock, GraduationCap, Layers, Sparkles, Target, Timer, Wand2, BookOpen, PenLine, Check, AlertTriangle, Dice5 } from 'lucide-react'
import { BASE } from '../lib/base'
import { CURRICULA } from '../lib/types'

/** Fades/slides elements in as they scroll into view. */
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.rv')
    if (!('IntersectionObserver' in window)) { els.forEach(e => e.classList.add('in')); return }
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .15 })
    els.forEach(e => io.observe(e))
    return () => io.disconnect()
  }, [])
}

const WORDS = ['understanding.', 'remembering.', 'acing exams.', 'enjoying it.']

function DemoQuestion() {
  const [picked, setPicked] = useState<number | null>(null)
  const [conf, setConf] = useState<string | null>(null)
  const opts = ['Oxygen', 'Carbon dioxide', 'Nitrogen']
  const done = picked !== null && conf !== null
  return (
    <div className="demo-q">
      <div className="eyebrow">Try it: Biology</div>
      <b className="demo-prompt">Which gas do plants take in for photosynthesis?</b>
      <div className="stack" style={{ gap: 8 }}>
        {opts.map((o, i) => (
          <button key={o} disabled={done} onClick={() => setPicked(i)}
            className={`opt ${done ? (i === 1 ? 'correct' : i === picked ? 'wrong' : '') : picked === i ? 'picked' : ''}`}>
            <span className="letter">{i + 1}</span>{o}
          </button>
        ))}
      </div>
      {picked !== null && !conf && (
        <div className="confidence reveal">
          {['Sure', 'Think so', 'Guessing'].map(c => <button key={c} onClick={() => setConf(c)}>{c}</button>)}
        </div>
      )}
      {done && (
        <div className="demo-result reveal">
          {picked === 1
            ? conf === 'Guessing' ? <><Dice5 size={16} /> Lucky guess! Scientio will bring this back so it really sticks.</> : <><Check size={16} /> Correct! It goes into your memory map.</>
            : conf === 'Sure' ? <><AlertTriangle size={16} /> Misconception spotted. You were sure but wrong, so it goes first in tomorrow's plan.</> : <><PenLine size={16} /> Not quite. It's added to your Revision Mix.</>}
          <button className="btn sm" onClick={() => { setPicked(null); setConf(null) }}>Try again</button>
        </div>
      )}
    </div>
  )
}

export default function Landing() {
  useReveal()
  const [w, setW] = useState(0)
  const hero = useRef<HTMLDivElement>(null)
  useEffect(() => { const t = setInterval(() => setW(x => (x + 1) % WORDS.length), 2600); return () => clearInterval(t) }, [])
  useEffect(() => {
    const el = hero.current
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const on = (e: PointerEvent) => { const r = el.getBoundingClientRect(); el.style.setProperty('--mx', String((e.clientX - r.left) / r.width - .5)); el.style.setProperty('--my', String((e.clientY - r.top) / r.height - .5)) }
    el.addEventListener('pointermove', on); return () => el.removeEventListener('pointermove', on)
  }, [])

  return (
    <div className="land">
      {/* HERO */}
      <section className="land-hero" ref={hero}>
        <div className="land-hero-text">
          <span className="pill a-in" style={{ ['--d' as string]: '0ms' }}><Sparkles size={14} /> Free for every student</span>
          <h1 className="land-title">
            <span className="a-word" style={{ ['--d' as string]: '80ms' }}>Stop rereading.</span><br />
            <em className="a-word" style={{ ['--d' as string]: '200ms' }}>Start</em>{' '}
            <span className="rotator" style={{ ['--d' as string]: '300ms' }}>{WORDS.map((x, i) => <span key={x} className={`rot ${i === w ? 'on' : ''}`} aria-hidden={i !== w}>{x}</span>)}</span>
          </h1>
          <p className="land-sub a-in" style={{ ['--d' as string]: '420ms' }}>Scientio turns your revision into a short daily plan. It knows what you're about to forget, catches the answers you're <b>sure</b> about but get wrong, and counts down to your exams.</p>
          <div className="row wrap a-in" style={{ ['--d' as string]: '540ms' }}>
            <Link to="/signin?mode=signup" className="btn primary lg shine">Start learning free <ArrowRight /></Link>
            <Link to="/about" className="btn lg">What is Scientio?</Link>
          </div>
          <div className="land-systems a-in" style={{ ['--d' as string]: '660ms' }}>
            {CURRICULA.map(c => <span key={c.id}><span aria-hidden>{c.flag}</span> {c.label}</span>)}
          </div>
        </div>
        <div className="land-visual a-in" style={{ ['--d' as string]: '300ms' }}>
          <div className="owl-halo" />
          <img className="owl-big" src={`${BASE}logo.png`} alt="Scientio logo" />
          <div className="float-card fc-1"><div className="fc-ic" style={{ background: 'var(--danger-soft)', color: 'var(--danger)' }}><AlertTriangle size={16} /></div><div><b>Fix 2 misconceptions</b><span>2 minutes, do these first</span></div></div>
          <div className="float-card fc-2"><svg width="44" height="44" viewBox="0 0 44 44"><circle cx="22" cy="22" r="17" stroke="var(--surface-2)" strokeWidth="6" fill="none" /><circle cx="22" cy="22" r="17" stroke="var(--success)" strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray="107" strokeDashoffset="25" transform="rotate(-90 22 22)" /></svg><div><b>Biology 78%</b><span>Memory map</span></div></div>
          <div className="float-card fc-3"><div className="fc-ic" style={{ background: 'var(--warn-soft)', color: 'var(--warn)' }}><CalendarClock size={16} /></div><div><b>Chemistry exam</b><span>in 6 days</span></div></div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="land-sec">
        <div className="sec-head rv"><div className="eyebrow">How it works</div><h2>Three steps. <em>Ten minutes a day.</em></h2></div>
        <div className="steps">
          {[
            { icon: BookOpen, t: 'Learn', d: 'Read clear explanations, formulas and word equations from verified teachers and top students.' },
            { icon: Target, t: 'Practise', d: 'Answer questions and say how sure you are. Scientio spots misconceptions and lucky guesses.' },
            { icon: Brain, t: 'Remember', d: 'Your daily plan brings back exactly what is fading, right before you forget it.' },
          ].map((s, i) => (
            <div key={s.t} className="step-card card rv" style={{ ['--i' as string]: i }}>
              <div className="step-num">{i + 1}</div>
              <div className="step-ic"><s.icon /></div>
              <h3>{s.t}</h3><p className="muted">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* TRY IT */}
      <section className="land-sec land-try">
        <div className="try-text rv">
          <div className="eyebrow">Try it now</div>
          <h2>The question that <em>knows you</em></h2>
          <p className="muted">Most apps only check whether you're right. Scientio also asks how sure you are, because being <b>confidently wrong</b> is the biggest problem in exams, and lucky guesses aren't real knowledge.</p>
          <ul className="ticks">
            <li><Check /> Misconceptions go to the top of your plan</li>
            <li><Check /> Lucky guesses come back until they stick</li>
            <li><Check /> Exam mode: timed, shuffled, no hints</li>
          </ul>
        </div>
        <div className="card rv try-card"><DemoQuestion /></div>
      </section>

      {/* FEATURES */}
      <section className="land-sec">
        <div className="sec-head rv"><div className="eyebrow">Everything you need</div><h2>Built for <em>real</em> students</h2></div>
        <div className="feat-grid">
          {[
            { icon: BadgeCheck, t: 'Teacher-verified', d: 'Look for the blue check: resources from real, verified educators.', c: 'var(--blue-check)' },
            { icon: Sparkles, t: "Today's plan", d: 'A short to-do list made from your mistakes, memory and exam dates.', c: 'var(--primary)' },
            { icon: Brain, t: 'Memory map', d: 'See which subjects are strong and which are quietly fading.', c: 'var(--teal)' },
            { icon: Layers, t: 'Smart flashcards', d: 'Cards return right before you would forget them.', c: 'var(--coral)' },
            { icon: Wand2, t: 'Notes → questions', d: 'Write "term: definition" notes and get flashcards and quizzes in one click.', c: 'var(--amber)' },
            { icon: Timer, t: 'Focus mode', d: '25 minutes, everything else hidden, then a well-earned break.', c: 'var(--success)' },
            { icon: GraduationCap, t: 'Exam mode', d: 'Timed, shuffled papers with a full review at the end.', c: 'var(--warn)' },
            { icon: CalendarClock, t: 'Exam countdown', d: 'Add your exams and your plan gets smarter as they get closer.', c: 'var(--danger)' },
          ].map((f, i) => (
            <div key={f.t} className="card hover feat rv" style={{ ['--i' as string]: i % 4 }}>
              <div className="feat-ic" style={{ color: f.c, background: `color-mix(in srgb, ${f.c} 13%, transparent)` }}><f.icon /></div>
              <h3>{f.t}</h3><p className="muted">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SYSTEMS */}
      <section className="land-sec">
        <div className="sec-head rv"><div className="eyebrow">Your curriculum</div><h2>British, International <em>or</em> American</h2></div>
        <div className="sys-grid">
          {CURRICULA.map((c, i) => (
            <div key={c.id} className="card sys-card rv" style={{ ['--i' as string]: i }}>
              <div className="sys-flag">{c.flag}</div><h3>{c.label}</h3>
              <div className="row wrap" style={{ gap: 6, justifyContent: 'center' }}>{c.levels.slice(0, 5).map(l => <span key={l} className="chip">{l}</span>)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="land-cta rv">
        <img src={`${BASE}logo-192.png`} alt="" width={72} height={72} className="cta-owl" />
        <h2>Ready to <em>actually</em> remember it?</h2>
        <p>Join free in 20 seconds with Google or email. No credit card, no catch.</p>
        <Link to="/signin?mode=signup" className="btn white lg">Create my free account <ArrowRight /></Link>
      </section>
    </div>
  )
}
