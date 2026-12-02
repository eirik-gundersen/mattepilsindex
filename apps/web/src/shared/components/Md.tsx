// Viser Md-tekst: en liten markdown for innhold vi skriver selv (data/types.ts i fagene beskriver formatet).
// Avsnitt, «- »/«1. »-lister, «## »/«### », |tabeller|, **fet**, `kode`, $…$/$$…$$ og ```-blokker.
// Innholdet er vårt eget og escapes i texToHtml.
import { texToHtml } from '#/shared/components/Tex'

type Block =
  | { kind: 'h'; level: 2 | 3; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }
  | { kind: 'code'; lang: string; text: string }

const cells = (l: string) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())

export function parseMd(src: string): Block[] {
  const out: Block[] = []
  let open = null as Block | null
  let code: { kind: 'code'; lang: string; text: string; indent: number; lines: string[] } | null = null
  const lines = src.replace(/^\n+|\s+$/g, '').split('\n')
  for (const raw of lines) {
    if (code) {
      if (raw.trim().startsWith('```')) {
        out.push({ kind: 'code', lang: code.lang, text: code.lines.map((l) => l.slice(code!.indent)).join('\n') })
        code = null
      } else code.lines.push(raw)
      continue
    }
    const line = raw.trim()
    const fence = line.match(/^```(\w*)/)
    const h = line.match(/^(#{2,3})\s+(.*)$/)
    const ul = line.match(/^-\s+(.*)$/)
    const ol = line.match(/^\d+\.\s+(.*)$/)
    if (fence) {
      code = { kind: 'code', lang: fence[1], text: '', indent: raw.indexOf('`'), lines: [] }
      open = null
    } else if (!line) open = null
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
  // En blokk uten avsluttende ``` tar resten av teksten.
  if (code) out.push({ kind: 'code', lang: code.lang, text: code.lines.map((l) => l.slice(code!.indent)).join('\n') })
  return out
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Inline: `kode` vises ordrett, resten går gjennom texToHtml (formler og fet). */
export function inlineHtml(s: string) {
  if (!s.includes('`')) return texToHtml(s)
  return s
    .split(/(`[^`]+`)/)
    .map((part) => (/^`[^`]+`$/.test(part) ? `<code>${esc(part.slice(1, -1))}</code>` : texToHtml(part)))
    .join('')
}

const html = (s: string) => ({ __html: inlineHtml(s) })

export function Md({ children, className = '' }: { children: string; className?: string }) {
  return (
    <div className={`md ${className}`}>
      {parseMd(children).map((b, i) => {
        if (b.kind === 'h') return b.level === 2 ? <h2 key={i} dangerouslySetInnerHTML={html(b.text)} /> : <h3 key={i} dangerouslySetInnerHTML={html(b.text)} />
        if (b.kind === 'p') return <div key={i} className="md-p" dangerouslySetInnerHTML={html(b.text)} />
        if (b.kind === 'code')
          return (
            <pre key={i} className="md-code" data-lang={b.lang || undefined}>
              <code>{b.text}</code>
            </pre>
          )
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
