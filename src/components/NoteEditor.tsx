import { useEffect, useRef, useState } from 'react'
import { Bold, Heading2, List, Quote, Sigma, KeyRound, Eye, PenLine, Columns2, Check, Loader2, AlertCircle } from 'lucide-react'
import { Markdown } from './Markdown'

export type SaveState = 'idle' | 'saving' | 'saved' | 'error'

/** A comfortable notes editor: formatting buttons, formulas, live preview and a clear save status. */
export function NoteEditor({ value, onChange, saveState, placeholder, autoFocus, minRows = 12 }: {
  value: string; onChange: (v: string) => void; saveState: SaveState; placeholder?: string; autoFocus?: boolean; minRows?: number
}) {
  const ref = useRef<HTMLTextAreaElement>(null)
  const [view, setView] = useState<'write' | 'preview' | 'split'>(() => (window.innerWidth > 1000 ? 'split' : 'write'))

  // keep the textarea tall enough for its content
  useEffect(() => {
    const t = ref.current; if (!t) return
    t.style.height = 'auto'; t.style.height = Math.max(t.scrollHeight, minRows * 24) + 'px'
  }, [value, view, minRows])

  function wrap(before: string, after = '', fallback = '') {
    const t = ref.current; if (!t) return
    const s = t.selectionStart, e = t.selectionEnd
    const sel = value.slice(s, e) || fallback
    const next = value.slice(0, s) + before + sel + after + value.slice(e)
    onChange(next)
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(s + before.length, s + before.length + sel.length) })
  }
  function line(prefix: string, fallback: string) {
    const t = ref.current; if (!t) return
    const s = t.selectionStart
    const lineStart = value.lastIndexOf('\n', s - 1) + 1
    const atEmpty = value.slice(lineStart, s).trim() === ''
    const insert = (atEmpty ? '' : '\n') + prefix + fallback
    const pos = atEmpty ? s : s
    const next = value.slice(0, pos) + insert + value.slice(pos)
    onChange(next)
    const start = pos + insert.length - fallback.length
    requestAnimationFrame(() => { t.focus(); t.setSelectionRange(start, start + fallback.length) })
  }

  const words = value.trim() ? value.trim().split(/\s+/).length : 0
  const tools: [typeof Bold, string, () => void][] = [
    [Bold, 'Bold', () => wrap('**', '**', 'important')],
    [Heading2, 'Heading', () => line('## ', 'Heading')],
    [List, 'Bullet point', () => line('- ', 'point')],
    [KeyRound, 'Key word: meaning (turns into a flashcard)', () => line('- **', 'Key word**: what it means')],
    [Quote, 'Quote', () => line('> ', 'quote')],
    [Sigma, 'Formula', () => wrap('$', '$', 'a^2 + b^2 = c^2')],
  ]

  return (
    <div className={`note-editor view-${view}`}>
      <div className="ne-bar">
        <div className="ne-tools">
          {tools.map(([Icon, label, fn]) => <button key={label} type="button" className="ne-tool" title={label} aria-label={label} onMouseDown={e => e.preventDefault()} onClick={fn}><Icon /></button>)}
        </div>
        <div className="ne-right">
          <span className={`ne-save s-${saveState}`}>
            {saveState === 'saving' && <><Loader2 className="spin" /> Saving</>}
            {saveState === 'saved' && <><Check /> Saved</>}
            {saveState === 'error' && <><AlertCircle /> Not saved, retrying</>}
          </span>
          <div className="ne-views" role="tablist" aria-label="View">
            <button type="button" className={view === 'write' ? 'on' : ''} onClick={() => setView('write')} title="Write"><PenLine /></button>
            <button type="button" className={`hide-sm ${view === 'split' ? 'on' : ''}`} onClick={() => setView('split')} title="Side by side"><Columns2 /></button>
            <button type="button" className={view === 'preview' ? 'on' : ''} onClick={() => setView('preview')} title="Preview"><Eye /></button>
          </div>
        </div>
      </div>
      <div className="ne-body">
        {view !== 'preview' && (
          <textarea ref={ref} className="ne-text" value={value} autoFocus={autoFocus} spellCheck
            placeholder={placeholder ?? 'Write in your own words…\n\nTip: lines like "**Osmosis**: water moving across a membrane" become flashcards with one tap.'}
            onChange={e => onChange(e.target.value)}
            onKeyDown={e => {
              if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); wrap('**', '**', 'important') }
            }} />
        )}
        {view !== 'write' && (
          <div className="ne-preview">{value.trim() ? <Markdown>{value}</Markdown> : <p className="faint">Your formatted notes appear here.</p>}</div>
        )}
      </div>
      <div className="ne-foot faint">{words} {words === 1 ? 'word' : 'words'}</div>
    </div>
  )
}
