import { useMemo, useState } from 'react'
import { ArrowRight, ArrowLeft, Check, GraduationCap, Presentation, Building2, HeartHandshake, User, Lock } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import type { Profile } from '../lib/types'
import { Logo } from './Logo'

type Role = NonNullable<Profile['role']>
type Age = NonNullable<Profile['age_band']>

const ROLES: { id: Role; t: string; d: string; icon: typeof User }[] = [
  { id: 'student', t: 'Student', d: 'I go to school, college or university', icon: GraduationCap },
  { id: 'teacher', t: 'Teacher', d: 'I teach a class or tutor', icon: Presentation },
  { id: 'staff', t: 'School staff', d: 'Head, office, IT or support', icon: Building2 },
  { id: 'parent', t: 'Parent or carer', d: 'I help a child with school', icon: HeartHandshake },
  { id: 'other', t: 'Something else', d: 'Just here to learn', icon: User },
]
const AGES: { id: Age; t: string }[] = [
  { id: 'under13', t: '12 or under' }, { id: '13-15', t: '13 to 15' }, { id: '16-17', t: '16 or 17' }, { id: '18+', t: '18 or over' },
]
const YEARS: Record<string, string[]> = {
  uk: ['Year 5', 'Year 6', 'Year 7', 'Year 8', 'Year 9', 'Year 10', 'Year 11', 'Year 12', 'Year 13'],
  us: ['Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
  other: ['University or college', 'Something else'],
}
const COUNTRIES = ['United Kingdom', 'United States', 'Kyrgyzstan', 'Kazakhstan', 'Russia', 'Turkey', 'India', 'Pakistan', 'United Arab Emirates', 'Canada', 'Australia', 'Germany', 'France', 'Spain', 'Nigeria', 'Egypt', 'China', 'Japan', 'South Korea', 'Brazil']

/** A short set of questions every new person answers once: who they are and how old they are. */
export function AboutYou() {
  const { profile, session, refreshProfile } = useAuth()
  const cardUser = !!session?.user.email?.endsWith('@students.scientio.invalid')
  const [role, setRole] = useState<Role | null>(cardUser ? 'student' : null)
  const [age, setAge] = useState<Age | null>(null)
  const [year, setYear] = useState('')
  const [school, setSchool] = useState(profile?.school ?? '')
  const [country, setCountry] = useState(profile?.country ?? '')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const steps = useMemo(() => {
    const s: ('role' | 'age' | 'year' | 'school' | 'country')[] = []
    if (!cardUser) s.push('role')
    s.push('age')
    if (role === 'student') s.push('year')
    if (role === 'teacher' || role === 'staff') s.push('school')
    s.push('country')
    return s
  }, [cardUser, role])
  const [i, setI] = useState(0)
  const step = steps[Math.min(i, steps.length - 1)]
  const adultOnly = role === 'teacher' || role === 'staff' || role === 'parent'
  const ageBlocked = adultOnly && !!age && age !== '18+'
  const can = step === 'role' ? !!role : step === 'age' ? !!age && !ageBlocked : step === 'year' ? !!year : step === 'school' ? school.trim().length >= 3 : true
  const last = i >= steps.length - 1

  async function finish() {
    if (!role || !age) return
    setBusy(true); setErr('')
    const { error } = await supabase.rpc('edu_save_about', { p_role: role, p_age: age, p_year: year, p_school: school, p_country: country })
    if (error) { setErr(errMsg(error)); setBusy(false); return }
    await refreshProfile()
  }
  function next() { if (!can) return; if (last) finish(); else { setErr(''); setI(i + 1) } }

  const first = profile?.display_name.split(' ')[0]
  return (
    <div className="about">
      <div className="about-card">
        <div className="about-top">
          <Logo size={30} />
          <div className="about-progress" aria-label={`Question ${i + 1} of ${steps.length}`}>
            {steps.map((s, k) => <i key={s} className={k < i ? 'done' : k === i ? 'on' : ''} />)}
          </div>
          <span className="faint">{i + 1} of {steps.length}</span>
        </div>

        <div className="about-body" key={step}>
          {step === 'role' && <>
            <h1>{first ? `${first}, who` : 'Who'} are you on Scientio?</h1>
            <p className="muted">So we can show you the right things. Pick the one that fits best.</p>
            <div className="about-roles">
              {ROLES.map(r => (
                <button key={r.id} className={`about-opt ${role === r.id ? 'on' : ''}`} onClick={() => { setRole(r.id); setAge(null) }} aria-pressed={role === r.id}>
                  <r.icon /><span><b>{r.t}</b><small>{r.d}</small></span>{role === r.id && <Check className="about-tick" />}
                </button>
              ))}
            </div>
          </>}

          {step === 'age' && <>
            <h1>How old are you?</h1>
            <p className="muted">{cardUser ? 'Your teacher made your account. This keeps Scientio right for your age.' : 'This keeps Scientio right for your age. Only you and Scientio can see it.'}</p>
            <div className="about-ages">
              {AGES.map(a => (
                <button key={a.id} className={`about-age ${age === a.id ? 'on' : ''}`} onClick={() => setAge(a.id)} aria-pressed={age === a.id}>{a.t}</button>
              ))}
            </div>
            {ageBlocked && (
              <div className="about-warn" role="alert">
                <Lock size={16} />
                <span>{role === 'parent' ? 'Parents and carers must be 18 or over.' : 'Teachers and school staff must be 18 or over.'} Still at school? <button className="linkish" onClick={() => { setRole('student'); setI(0) }}>Pick Student</button></span>
              </div>
            )}
          </>}

          {step === 'year' && <>
            <h1>Which year are you in?</h1>
            <p className="muted">Pick the one your school uses.</p>
            {Object.entries(YEARS).map(([k, list]) => (
              <div key={k} className="about-years">
                {list.map(y => <button key={y} className={`about-chip ${year === y ? 'on' : ''}`} onClick={() => setYear(y)} aria-pressed={year === y}>{y}</button>)}
              </div>
            ))}
          </>}

          {step === 'school' && <>
            <h1>Where do you {role === 'teacher' ? 'teach' : 'work'}?</h1>
            <p className="muted">The name of your school or college. You can set it up on Scientio afterwards.</p>
            <input className="input about-input" autoFocus maxLength={120} value={school} onChange={e => setSchool(e.target.value)} onKeyDown={e => e.key === 'Enter' && next()} placeholder="Riverside Academy" />
          </>}

          {step === 'country' && <>
            <h1>Which country are you in?</h1>
            <p className="muted">Optional. It helps us show the right courses and dates.</p>
            <input className="input about-input" list="about-countries" maxLength={60} value={country} onChange={e => setCountry(e.target.value)} onKeyDown={e => e.key === 'Enter' && next()} placeholder="Start typing" />
            <datalist id="about-countries">{COUNTRIES.map(c => <option key={c} value={c} />)}</datalist>
            <p className="faint about-lock"><Lock size={13} /> Your role and age can't be changed later without asking Scientio, so check them before you finish.</p>
          </>}
        </div>

        {err && <p className="form-err" role="alert">{err}</p>}
        <div className="about-actions">
          {i > 0 ? <button className="btn ghost" onClick={() => { setErr(''); setI(i - 1) }}><ArrowLeft /> Back</button> : <span />}
          <button className="btn primary lg" disabled={!can || busy} onClick={next}>
            {busy ? <span className="spinner sm light" /> : last ? <>Finish <Check /></> : <>Continue <ArrowRight /></>}
          </button>
        </div>
      </div>
    </div>
  )
}
