import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Zap, BadgeCheck, Coins, Rocket, Check, Minus, Crown, Clock } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useToast } from '../components/Toast'

const PERKS = [
  { icon: Zap, title: 'Priority review', text: 'Your resources are checked in 1–3 days instead of 4–7.' },
  { icon: BadgeCheck, title: 'Green check', text: 'Publish many great resources and earn the Verified creator badge.' },
  { icon: Coins, title: 'Sell resources', text: 'First in line to set prices and get paid when paid resources launch.' },
  { icon: Rocket, title: 'Stand out', text: 'Go+ badge on your profile and next to your name everywhere.' },
]

const ROWS: [string, string | boolean, string | boolean][] = [
  ['Create private revision, questions & flashcards', true, true],
  ['Publish to Discover', true, true],
  ['Review time', '4–7 days', '1–3 days'],
  ['Revision Mix & spaced repetition', true, true],
  ['Eligible for green Verified creator check', false, true],
  ['Sell your resources (coming soon)', false, true],
  ['Go+ profile badge', false, true],
]

function Cell({ v }: { v: string | boolean }) {
  if (v === true) return <Check size={18} color="var(--success)" />
  if (v === false) return <Minus size={18} color="var(--text-3)" />
  return <b>{v}</b>
}

export default function GoPlus() {
  const { profile } = useAuth()
  const toast = useToast()
  const [waiting, setWaiting] = useState(false)

  useEffect(() => {
    if (!profile || profile.go_plus) return
    supabase.from('edu_support_tickets').select('id').eq('user_id', profile.id).eq('subject', 'Go+ waitlist').limit(1)
      .then(({ data }) => setWaiting(!!data?.length))
  }, [profile])

  async function join() {
    if (!profile) return
    const { error } = await supabase.from('edu_support_tickets').insert({ user_id: profile.id, subject: 'Go+ waitlist', message: 'I would like early access to Scientio Go+.' })
    if (error) return toast(errMsg(error), 'error')
    setWaiting(true); toast("You're on the Go+ waitlist ✦")
  }

  return (
    <div className="stack" style={{ gap: 22 }}>
      <section className="gp-hero">
        <div className="gp-stars" aria-hidden />
        <div className="gp-orb" aria-hidden />
        <div style={{ position: 'relative' }}>
          <div className="gp-logo">✦ Go+</div>
          <h1>Your resources, reviewed faster and seen by more students.</h1>
          <p>Scientio Go+ is for teachers and students who take creating seriously.</p>
          {profile?.go_plus ? (
            <div className="row wrap">
              <span className="gp-status"><Crown size={16} /> {profile.is_owner ? 'Founder — Go+ included forever' : 'Go+ is active on your account'}</span>
              <Link to="/create" className="btn white lg">Create a resource</Link>
            </div>
          ) : (
            <div className="row wrap">
              <button className="btn white lg" onClick={join} disabled={waiting}>{waiting ? "You're on the waitlist ✓" : 'Join the Go+ waitlist'}</button>
              <span className="gp-status"><Clock size={16} /> Subscriptions open soon</span>
            </div>
          )}
        </div>
      </section>

      <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        {PERKS.map(p => (
          <div key={p.title} className="card hover stack" style={{ gap: 8 }}>
            <div className="gp-perk-icon"><p.icon /></div>
            <h3 style={{ margin: 0 }}>{p.title}</h3>
            <p className="muted" style={{ margin: 0 }}>{p.text}</p>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="gp-table">
          <thead><tr><th>Compare</th><th>Free</th><th className="gp-col">✦ Go+</th></tr></thead>
          <tbody>{ROWS.map(([label, a, b]) => <tr key={label}><td>{label}</td><td><Cell v={a} /></td><td className="gp-col"><Cell v={b} /></td></tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}
