import type { Pair } from '../lib/autogen'
import { quickzyLink, gameSize } from '../lib/quickzy'

/** Quickzy's lightning mark, drawn simply. */
function QzMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <rect width="24" height="24" rx="7" fill="#6b4cff" />
      <path d="M13.2 4.5 7.5 13h4l-1.2 6.5L16.5 11h-4l.7-6.5Z" fill="#fff" />
    </svg>
  )
}

type Q = { prompt: string; options: string[]; correct_index: number | null; kind?: string }

export function QuickzyButton({ title, subject, id, cards = [], questions = [], small, label = 'Play in Quickzy' }:
  { title: string; subject?: string; id?: string; cards?: Pair[]; questions?: Q[]; small?: boolean; label?: string }) {
  const n = gameSize(cards, questions)
  if (n < 2) return null
  return (
    <a className={`btn qz-btn ${small ? 'sm' : ''}`} href={quickzyLink({ title, subject, id, cards, questions })} target="_blank" rel="noopener"
      title={`${n} questions as a Quickzy game: Classic, Speed Run, Survival, Bubble Pop and more`}>
      <QzMark /> {label}
    </a>
  )
}
