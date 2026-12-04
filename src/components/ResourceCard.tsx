import { Link } from 'react-router-dom'
import { BookOpen, FileText, Presentation, Sigma, StickyNote, Sparkles, Star, Clock, Lock } from 'lucide-react'
import type { Resource } from '../lib/types'
import { KIND_LABEL } from '../lib/types'
import { Avatar } from './Avatar'
import { NameBadges } from './Badges'
import { SubjectCover } from './Art'
import { curriculumOf } from '../lib/types'
import { useGame } from '../lib/gamectx'
import { masteryOf } from '../lib/mastery'

const ICON = { guide: BookOpen, formulas: Sigma, notes: StickyNote, presentation: Presentation, document: FileText, revision: Sparkles }

export function StatusChip({ r }: { r: Resource }) {
  if (r.visibility === 'private') return <span className="chip"><Lock /> Private</span>
  if (r.status === 'approved') return <span className="chip success">Published</span>
  if (r.status === 'rejected') return <span className="chip danger">Needs changes</span>
  const due = r.review_due_at ? new Date(r.review_due_at) : null
  return <span className="chip warn"><Clock /> In review{due ? `, by ${due.toLocaleDateString()}` : ''}</span>
}

export function ResourceCard({ r, showStatus }: { r: Resource; showStatus?: boolean }) {
  const Icon = ICON[r.kind] ?? BookOpen
  const { mastery } = useGame()
  const m = mastery[r.id]
  const mv = m ? masteryOf(m, { hasBody: !!r.body?.trim() }) : null
  return (
    <Link to={`/r/${r.id}`} className="card hover rcard">
      <div className="rcard-cover"><SubjectCover subject={r.subject} image={r.cover_url} height={112} /></div>
      <div className="row between">
        <div className="kind"><Icon /></div>
        {showStatus ? <StatusChip r={r} /> : <span className="chip primary">{r.subject}</span>}
      </div>
      <div>
        <h3>{r.title}</h3>
        <div className="faint">{curriculumOf(r.curriculum) ? `${curriculumOf(r.curriculum)!.flag} ` : ''}{KIND_LABEL[r.kind]}{r.level ? `, ${r.level}` : ''}</div>
      </div>
      {r.summary && <div className="sum">{r.summary}</div>}
      {mv && (
        <div className="rcard-mastery" title="How well you know this">
          <span className="carry-bar"><i className={`stage-${mv.stage.tone}`} style={{ width: `${Math.max(mv.pct, 3)}%` }} /></span>
          <span>{mv.pct}% {mv.stage.label.toLowerCase()}</span>
        </div>
      )}
      <div className="foot">
        {r.author ? (
          <span className="row" style={{ gap: 6, minWidth: 0 }}>
            <Avatar url={r.author.avatar_url} name={r.author.display_name} size={22} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.author.display_name}</span>
            <NameBadges p={r.author} size={14} />
          </span>
        ) : <span>{new Date(r.updated_at).toLocaleDateString()}</span>}
        {r.rating_count > 0 && <span className="stars"><Star />{Number(r.rating_avg).toFixed(1)}</span>}
      </div>
    </Link>
  )
}
