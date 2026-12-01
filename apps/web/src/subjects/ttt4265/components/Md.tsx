// Viser Md-tekst (se data/types.ts). Innholdet er vårt eget og escapes i texToHtml.
import { texToHtml } from '#/shared/components/Tex'

type Block =
  | { kind: 'h'; level: 2 | 3; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }

const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

export function parseMd(src: string): Block[] {
  const out: Block[] = []
  let open = null as Block | null
  for (const raw of src.trim().split('\n')) {
    const line = raw.trim()
    const h = line.match(/^(#{2,3})\s+(.*)$/)
    const ul = line.match(/^-\s+(.*)$/)
    const ol = line.match(/^\d+\.\s+(.*)$/)
    if (!line) open = null
    else if (h) {
      out.push({ kind: 'h', level: h[1].length as 2 | 3, text: h[2] })
      open = null
    } else if (line.startsWith('|')) {
      if (open?.kind === 'table') {
        if (!/^\|[\s:|-]+\|$/.test(line)) open.rows.push(cells(line))
      } else out.push((open = { kind: 'table', head: cells(line), rows: [] }))
    } else if (ul || ol) {
      const kind = ul ? 'ul' : 'ol'
      const text = (ul ?? ol)![1]
      if (open?.kind === kind) open.items.push(text)
      else out.push((open = { kind, items: [text] }))
    } else if (open?.kind === 'p') open.text += ' ' + line
    else if (open && (open.kind === 'ul' || open.kind === 'ol')) open.items[open.items.length - 1] += ' ' + line
    else out.push((open = { kind: 'p', text: line }))
  }
  return out
}

const html = (s: string) => ({ __html: texToHtml(s) })

export function Md({ children, className = '' }: { children: string; className?: string }) {
  return (
    <div className={`md ${className}`}>
      {parseMd(children).map((b, i) => {
        if (b.kind === 'h') return b.level === 2 ? <h2 key={i} dangerouslySetInnerHTML={html(b.text)} /> : <h3 key={i} dangerouslySetInnerHTML={html(b.text)} />
        if (b.kind === 'p') return <div key={i} className="md-p" dangerouslySetInnerHTML={html(b.text)} />
        if (b.kind === 'table')
          return (
            <div key={i} className="md-table">
              <table>
                <thead>
                  <tr>{b.head.map((c, j) => <th key={j} dangerouslySetInnerHTML={html(c)} />)}</tr>
                </thead>
                <tbody>
                  {b.rows.map((r, k) => (
                    <tr key={k}>{r.map((c, j) => <td key={j} dangerouslySetInnerHTML={html(c)} />)}</tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        const L = b.kind
        return <L key={i}>{b.items.map((t, j) => <li key={j} dangerouslySetInnerHTML={html(t)} />)}</L>
      })}
    </div>
  )
}
