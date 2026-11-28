import { CURRICULA, type Curriculum } from '../lib/types'

/** Segmented picker: British / International / American (optionally "All" or "Not set"). */
export function CurriculumPicker({ value, onChange, allLabel }: { value: Curriculum | null; onChange: (c: Curriculum | null) => void; allLabel?: string }) {
  return (
    <div className="tabs" role="radiogroup" aria-label="Education system">
      {allLabel && <button type="button" role="radio" aria-checked={value === null} className={value === null ? 'on' : ''} onClick={() => onChange(null)}>{allLabel}</button>}
      {CURRICULA.map(c => (
        <button type="button" key={c.id} role="radio" aria-checked={value === c.id} className={value === c.id ? 'on' : ''} onClick={() => onChange(c.id)}>
          <span aria-hidden>{c.flag}</span> {c.label}
        </button>
      ))}
    </div>
  )
}

export function CurriculumChip({ value }: { value: Curriculum | null | undefined }) {
  const c = CURRICULA.find(x => x.id === value)
  if (!c) return null
  return <span className="chip" title={`${c.label} system`}><span aria-hidden>{c.flag}</span> {c.label}</span>
}
