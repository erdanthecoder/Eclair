import { useState } from 'react'
import { ArrowRight, ArrowLeft, Check, Plus, Trash2, Sparkles } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { CURRICULA, SUBJECTS, type Curriculum } from '../lib/types'
import { Logo } from './Logo'
import { useToast } from './Toast'

export const ONBOARD_KEY = 'scientio-onboarded'

/** Lightweight confetti burst on a throwaway canvas. */
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const c = document.createElement('canvas')
  c.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:300'
  c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio
  document.body.appendChild(c)
  const ctx = c.getContext('2d')!; ctx.scale(devicePixelRatio, devicePixelRatio)
  const colors = ['#5b3df5', '#ffb547', '#ff6b4a', '#0f9d8a', '#ffd36e', '#a493ff']
  const parts = Array.from({ length: 140 }, () => ({
    x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 4,
    r: Math.random() * 6 + 4, c: colors[Math.floor(Math.random() * colors.length)], a: Math.random() * 6, va: (Math.random() - .5) * .3,
  }))
  let f = 0
  const tick = () => {
    ctx.clearRect(0, 0, innerWidth, innerHeight)
    for (const p of parts) {
      p.vy += .42; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - f / 140)
      ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore()
    }
    if (++f < 150) requestAnimationFrame(tick); else c.remove()
  }
  requestAnimationFrame(tick)
}

type ExamDraft = { subject: string; date: string }

export function Onboarding({ onDone }: { onDone: () => void }) {
  const { profile, refreshProfile } = useAuth()
  const toast = useToast()
  const [step, setStep] = useState(0)
  const [name, setName] = useState(profile?.display_name ?? '')
  const [curriculum, setCurriculum] = useState<Curriculum | null>(profile?.curriculum ?? null)
  const [subjects, setSubjects] = useState<string[]>(profile?.subjects ?? [])
  const [exams, setExams] = useState<ExamDraft[]>([])
  const [busy, setBusy] = useState(false)
  const [dir, setDir] = useState(1)

  const steps = ['You', 'System', 'Subjects', 'Exams']
  const go = (n: number) => { setDir(n > step ? 1 : -1); setStep(n) }
  const canNext = step === 0 ? name.trim().length > 0 : step === 1 ? !!curriculum : step === 2 ? subjects.length > 0 : true

  function skip() { try { localStorage.setItem(ONBOARD_KEY, '1') } catch { /* ignore */ } onDone() }

  async function finish() {
    if (!profile) return
    setBusy(true)
    try {
      const { error } = await supabase.from('edu_profiles').update({ display_name: name.trim().slice(0, 60), curriculum, subjects: subjects.slice(0, 8) }).eq('id', profile.id)
      if (error) throw error
      const rows = exams.filter(e => e.date).map(e => ({ user_id: profile.id, subject: e.subject, title: `${e.subject} exam`, exam_date: e.date }))
      if (rows.length) { const { error: e2 } = await supabase.from('edu_exams').insert(rows); if (e2) throw e2 }
      try { localStorage.setItem(ONBOARD_KEY, '1') } catch { /* ignore */ }
      confetti()
      await refreshProfile()
      onDone()
    } catch (e) { toast(errMsg(e), 'error') }
    setBusy(false)
  }

  const today = new Date().toISOString().slice(0, 10)
  return (
    <div className="onb">
      <div className="aurora" aria-hidden><i /><i /><i /><i /></div>
      <div className="onb-card">
        <div className="row between">
          <div className="row" style={{ gap: 10 }}><Logo size={34} /><b>Let's set up Scientio</b></div>
          <button className="btn ghost sm" onClick={skip}>Skip</button>
        </div>
        <div className="onb-steps">
          {steps.map((s, i) => <div key={s} className={`onb-step ${i < step ? 'done' : i === step ? 'on' : ''}`}><span>{i < step ? <Check size={13} /> : i + 1}</span>{s}</div>)}
        </div>

        <div className="onb-body" key={step} style={{ ['--dir' as string]: dir }}>
          {step === 0 && <>
            <h1>Hi! What should we <em>call you?</em></h1>
            <p className="muted">This is how you'll appear on your resources and reviews.</p>
            <input className="input onb-input" autoFocus maxLength={60} value={name} onChange={e => setName(e.target.value)} onKeyDown={e => e.key === 'Enter' && canNext && go(1)} placeholder="Your name" />
          </>}

          {step === 1 && <>
            <h1>Which <em>system</em> do you study?</h1>
            <p className="muted">We'll show resources and levels that match it.</p>
            <div className="onb-systems">
              {CURRICULA.map(c => (
                <button key={c.id} className={`onb-sys ${curriculum === c.id ? 'on' : ''}`} onClick={() => setCurriculum(c.id)}>
                  <span className="onb-flag">{c.flag}</span>
                  <b>{c.label}</b>
                  <span className="faint">{c.levels.slice(0, 3).join(' · ')}</span>
                  {curriculum === c.id && <span className="onb-tick"><Check size={14} /></span>}
                </button>
              ))}
            </div>
          </>}

          {step === 2 && <>
            <h1>Pick your <em>subjects</em></h1>
            <p className="muted">Choose as many as you like. You can change them later in Settings.</p>
            <div className="onb-chips">
              {SUBJECTS.map(s => {
                const on = subjects.includes(s)
                return <button key={s} className={`onb-chip ${on ? 'on' : ''}`} onClick={() => setSubjects(on ? subjects.filter(x => x !== s) : [...subjects, s])}>{on && <Check size={14} />}{s}</button>
              })}
            </div>
          </>}

          {step === 3 && <>
            <h1>Any <em>exams</em> coming up?</h1>
            <p className="muted">Optional, but your daily plan gets much smarter: it focuses on whatever is closest and weakest.</p>
            <div className="stack" style={{ gap: 8 }}>
              {exams.map((e, i) => (
                <div key={i} className="row" style={{ gap: 8 }}>
                  <select className="input" value={e.subject} onChange={ev => setExams(x => x.map((y, k) => (k === i ? { ...y, subject: ev.target.value } : y)))}>
                    {(subjects.length ? subjects : SUBJECTS).map(s => <option key={s}>{s}</option>)}
                  </select>
                  <input className="input" type="date" min={today} value={e.date} onChange={ev => setExams(x => x.map((y, k) => (k === i ? { ...y, date: ev.target.value } : y)))} />
                  <button className="btn ghost sm" onClick={() => setExams(x => x.filter((_, k) => k !== i))} aria-label="Remove"><Trash2 /></button>
                </div>
              ))}
              {exams.length < 6 && <button className="btn" style={{ alignSelf: 'flex-start' }} onClick={() => setExams(x => [...x, { subject: subjects[0] ?? 'Mathematics', date: '' }])}><Plus /> Add an exam</button>}
            </div>
          </>}
        </div>

        <div className="row between" style={{ marginTop: 22 }}>
          {step > 0 ? <button className="btn ghost" onClick={() => go(step - 1)}><ArrowLeft /> Back</button> : <span />}
          {step < 3
            ? <button className="btn primary lg" disabled={!canNext} onClick={() => go(step + 1)}>Continue <ArrowRight /></button>
            : <button className="btn primary lg shine" disabled={busy} onClick={finish}><Sparkles /> {busy ? 'Setting up…' : 'Start learning'}</button>}
        </div>
      </div>
    </div>
  )
}
