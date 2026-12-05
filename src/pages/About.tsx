import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Heart, Lightbulb, Shield, Users, BadgeCheck, Zap, ChevronDown, ArrowRight } from 'lucide-react'
import { BASE } from '../lib/base'
import { useAuth } from '../lib/auth'

const FAQ: [string, string][] = [
  ['Is Éclair free?', 'Yes. Every student can learn, practise and revise for free. Go+ is an optional upgrade for creators who want faster reviews and extra perks.'],
  ['Who writes the resources?', 'Teachers and strong students. Every public resource is reviewed before it appears in Discover, and verified teachers get a blue check.'],
  ['Which systems do you support?', 'British (KS3, GCSE, A-Level), International (IGCSE, IB) and American (Middle & High School, AP, SAT).'],
  ['Can I make my own revision?', 'Absolutely. Create private notes, questions and flashcards that only you can see, or turn your notes into a quiz with one click.'],
  ['Is my account safe?', 'Your data is protected with database-level security, and you can switch on two-step verification with an authenticator app in Settings.'],
  ['How do I become Teacher verified?', 'Go to Settings → Badges & verification and tell us where you teach. The Éclair team reviews every request by hand.'],
]

export default function About() {
  const { hash } = useLocation()
  const { session } = useAuth()
  useEffect(() => { if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' }) }, [hash])
  return (
    <div className="about">
      <section className="about-hero">
        <img src={`${BASE}logo.png`} alt="Éclair, a white polar bear cub reading an open book called Resources" className="about-owl" />
        <div>
          <div className="eyebrow">About us</div>
          <h1>Éclair means <em>a flash.</em></h1>
          <p className="land-sub">In French, an éclair is a flash of lightning, and that sudden moment something finally makes sense. We built Éclair because too many students reread their notes for hours, feel ready, and still forget everything in the exam. Real learning means testing yourself, fixing what you're sure about but wrong, and coming back at the right time.</p>
        </div>
      </section>

      <section className="about-grid">
        {[
          { icon: Lightbulb, t: 'Our mission', d: 'Help every student truly understand their subjects, with less stress and less wasted time.' },
          { icon: Heart, t: 'Made for students', d: 'Clear, calm and friendly. No ads, no noise, just what helps you learn.' },
          { icon: Users, t: 'Built with teachers', d: 'Verified educators share their best explanations, methods and questions.' },
          { icon: Shield, t: 'Safe and private', d: 'Your notes stay yours. Private revision is only ever visible to you.' },
        ].map(v => (
          <div key={v.t} className="card hover rv in"><div className="feat-ic" style={{ color: 'var(--primary)', background: 'var(--primary-soft)' }}><v.icon /></div><h3>{v.t}</h3><p className="muted">{v.d}</p></div>
        ))}
      </section>

      <section className="about-split" id="students">
        <div className="card about-panel">
          <div className="eyebrow">For students</div>
          <h2>Revise smarter, <em>not longer</em></h2>
          <ul className="ticks">
            <li>A daily plan made from your own mistakes</li>
            <li>Memory map that shows what's fading</li>
            <li>Exam mode and Focus mode</li>
            <li>Flashcards that come back at the perfect time</li>
          </ul>
        </div>
        <div className="card about-panel" id="teachers">
          <div className="eyebrow">For teachers</div>
          <h2>Share what you <em>know best</em></h2>
          <ul className="ticks">
            <li>Publish explanations, slides, documents and books by unit</li>
            <li>Earn the <span style={{ color: 'var(--blue-check)', fontWeight: 700 }}><BadgeCheck size={15} style={{ verticalAlign: -2 }} /> Teacher verified</span> check</li>
            <li>See ratings and reviews from students</li>
            <li><Zap size={14} style={{ verticalAlign: -2 }} /> Go+: faster reviews, and selling resources is coming soon</li>
          </ul>
        </div>
      </section>

      <section className="about-faq" id="faq">
        <div className="sec-head"><div className="eyebrow">Questions</div><h2>Frequently <em>asked</em></h2></div>
        <div className="card" style={{ padding: '6px 20px' }}>
          {FAQ.map(([q, a]) => (
            <details key={q} className="faq-item">
              <summary>{q}<ChevronDown size={18} /></summary>
              <p className="muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {!session && (
        <section className="land-cta">
          <h2>Start learning <em>today</em></h2>
          <p>Free forever for students. Takes 20 seconds.</p>
          <Link to="/signin?mode=signup" className="btn white lg">Get started <ArrowRight /></Link>
        </section>
      )}
      <p className="about-credit">Our mascot photo is "Copernicus, Polar Bear Cub" by <a href="https://www.flickr.com/people/37660097@N08" target="_blank" rel="noreferrer">thepeachpeddler</a>, used under <a href="https://creativecommons.org/licenses/by/2.0/" target="_blank" rel="noreferrer">CC BY 2.0</a>. We cropped it and added the book.</p>
    </div>
  )
}
