import { Children, isValidElement, type ReactNode } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import rehypeKatex from 'rehype-katex'
import 'katex/dist/katex.min.css'

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-').slice(0, 60)
}
function text(n: ReactNode): string {
  return Children.toArray(n).map(c => (typeof c === 'string' || typeof c === 'number' ? String(c) : isValidElement(c) ? text((c.props as { children?: ReactNode }).children) : '')).join('')
}

// Raw HTML is never rendered (react-markdown escapes it), so user content is XSS-safe.
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          a: ({ href, children }) => <a href={href} target="_blank" rel="noopener noreferrer nofollow">{children}</a>,
          h2: ({ children }) => <h2 id={slugify(text(children))}>{children}</h2>,
          h3: ({ children }) => <h3 id={slugify(text(children))}>{children}</h3>,
          img: ({ src, alt }) => <img src={typeof src === 'string' ? src : undefined} alt={alt ?? ''} loading="lazy" />,
        }}
      >{children}</ReactMarkdown>
    </div>
  )
}

export function tocOf(md: string) {
  return md.split('\n').map(l => /^(#{2,3})\s+(.+)$/.exec(l.trim())).filter(Boolean)
    .map(m => ({ level: m![1].length, title: m![2].replace(/[*_`$]/g, ''), id: slugify(m![2].replace(/[*_`$]/g, '')) }))
}
