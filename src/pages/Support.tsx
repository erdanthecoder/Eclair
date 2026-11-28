import { useEffect, useState, type FormEvent } from 'react'
import { LifeBuoy, Send, ChevronDown } from 'lucide-react'
import { supabase, errMsg } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useToast } from '../components/Toast'

type Ticket = { id: string; subject: string; message: string; status: string; reply: string; created_at: string }

const FAQ = [
  ['How do I get the blue "Teacher verified" check?', 'Go to Settings → Badges & verification and send a request with evidence of your teaching role (school, subject, a link to a staff page). The EduResource team reviews every request by hand.'],
  ['What is the green check?', 'Verified creators: Go+ members who consistently publish many high-quality resources.'],
  ['How long does review take?', 'Standard accounts: 4–7 days. Go+ members: priority review in 1–3 days. Private resources never need review.'],
  ['Can I sell my resources?', 'Paid resources are coming soon. Creators will be able to set a price and get paid out securely.'],
  ['How do I secure my account?', 'Settings → Security: add an authenticator app (Google Authenticator, Authy, 1Password, Microsoft Authenticator).'],
]

export default function Support() {
  const { profile } = useAuth()
  const toast = useToast()
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [busy, setBusy] = useState(false)

  const load = () => { if (profile) supabase.from('edu_support_tickets').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).then(({ data }) => setTickets((data ?? []) as Ticket[])) }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, [profile])

  async function send(e: FormEvent) {
    e.preventDefault(); if (!profile) return
    setBusy(true)
    const { error } = await supabase.from('edu_support_tickets').insert({ user_id: profile.id, subject: subject.trim(), message: message.trim() })
    setBusy(false)
    if (error) return toast(errMsg(error), 'error')
    setSubject(''); setMessage(''); toast('Message sent — we usually reply within 48 hours'); load()
  }

  return (
    <div className="stack" style={{ maxWidth: 820, gap: 18 }}>
      <div><h1><LifeBuoy size={26} style={{ verticalAlign: -4, color: 'var(--primary)' }} /> EduResource Support</h1><p className="muted">Questions, bugs, reports or verification help — we're here.</p></div>
      <div className="card stack" style={{ gap: 4 }}>
        {FAQ.map(([q, a]) => (
          <details key={q} style={{ padding: '10px 4px', borderBottom: '1px solid var(--border)' }}>
            <summary style={{ cursor: 'pointer', fontWeight: 650, listStyle: 'none', display: 'flex', justifyContent: 'space-between' }}>{q}<ChevronDown size={18} /></summary>
            <p className="muted" style={{ margin: '8px 0 0' }}>{a}</p>
          </details>
        ))}
      </div>
      <form className="card stack" onSubmit={send}>
        <h2 style={{ margin: 0 }}>Contact the team</h2>
        <label className="field">Subject<input className="input" required minLength={3} maxLength={140} value={subject} onChange={e => setSubject(e.target.value)} /></label>
        <label className="field">Message<textarea className="input" required minLength={5} maxLength={5000} rows={5} value={message} onChange={e => setMessage(e.target.value)} /></label>
        <button className="btn primary" style={{ alignSelf: 'flex-start' }} disabled={busy}><Send /> Send</button>
      </form>
      {tickets.length > 0 && <>
        <h2>Your conversations</h2>
        {tickets.map(t => (
          <div key={t.id} className="card stack" style={{ gap: 8 }}>
            <div className="row between"><b>{t.subject}</b><span className={`chip ${t.status === 'answered' ? 'success' : t.status === 'open' ? 'warn' : ''}`}>{t.status}</span></div>
            <p className="muted" style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{t.message}</p>
            {t.reply && <div style={{ borderLeft: '4px solid var(--primary)', padding: '6px 12px', background: 'var(--primary-soft)', borderRadius: '0 10px 10px 0', whiteSpace: 'pre-wrap' }}><b>EduResource Support:</b> {t.reply}</div>}
          </div>
        ))}
      </>}
    </div>
  )
}
