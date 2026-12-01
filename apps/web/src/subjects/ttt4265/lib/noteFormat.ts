// Notattekst til HTML: TeX mellom $…$, $$…$$, \(…\) eller \[…\], og **fet**, *kursiv*, `kode`, «- » og # overskrift.
// Tekst limt inn fra en chat er ofte markdown-escapet (\\[ for \[, \_ for _, \\, for \,). Det ryddes opp her.
// Alt annet escapes. Hentet fra «Husk» i TMA4420 (sites/tma4420/src/lib/note-format.ts).
import katex from 'katex'

// $$ før $, så $$ ikke leses som to tomme $…$. Gruppe 1 og 4 er omvendt skråstrek fra en escapet innliming.
const MATH = /(\\?)\\\[([\s\S]+?)\\?\\\]|\$\$([\s\S]+?)\$\$|(\\?)\\\(([\s\S]+?)\\?\\\)|\$([^$\n]+?)\$/g

export type Part = { math: false; text: string } | { math: true; tex: string; display: boolean }

export function splitMath(src: string): Part[] {
  const parts: Part[] = []
  let last = 0
  for (const m of src.matchAll(MATH)) {
    if (m.index > last) parts.push({ math: false, text: src.slice(last, m.index) })
    const [, escD, d1, d2, escI, i1, i2] = m
    parts.push({ math: true, display: (d1 ?? d2) !== undefined, tex: unescapeTex(d1 ?? d2 ?? i1 ?? i2 ?? '', !!(escD || escI)) })
    last = m.index + m[0].length
  }
  if (last < src.length) parts.push({ math: false, text: src.slice(last) })
  return parts
}

function unescapeTex(tex: string, escaped: boolean) {
  let t = tex.replace(/\\([_*])/g, '$1')
  // Ett pass, så et linjeskift \\ laget av \\\ ikke halveres en gang til. \\ foran mellomrom er fortsatt et linjeskift.
  if (escaped) t = t.replace(/\\{3,4}|\\\\(?=[,;:!>{}|#&%$])/g, (m) => (m.length > 2 ? '\\\\' : '\\'))
  return t.trim()
}

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function mathToHtml(tex: string, displayMode: boolean) {
  try {
    return katex.renderToString(tex, { displayMode, throwOnError: false, strict: false })
  } catch {
    return escapeHtml(tex)
  }
}

const formatText = (text: string) =>
  escapeHtml(text.replace(/\\([\\`*_{}[\]()#+\-.!|>~])/g, '$1'))
    .replace(/^#{1,6}[ \t]+(.+)$/gm, '<strong>$1</strong>')
    .replace(/^[ \t]*[-*][ \t]+/gm, '• ')
    .replace(/`([^`\n]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\w)/g, '$1<em>$2</em>')

/** Til en beholder med `white-space: pre-line`. */
export function noteToHtml(src: string) {
  const parts = splitMath(src.replace(/\r\n?/g, '\n'))
  return parts
    .map((p, i) => {
      if (p.math) return mathToHtml(p.tex, p.display)
      // En formel på egen linje er en blokk. Linjeskiftene rundt ville bare gitt tomme linjer.
      const prev = parts[i - 1]
      const next = parts[i + 1]
      let { text } = p
      if (prev?.math && prev.display) text = text.replace(/^[ \t]*\n/, '')
      if (next?.math && next.display) text = text.replace(/\n[ \t]*$/, '')
      return formatText(text.replace(/\n{3,}/g, '\n\n'))
    })
    .join('')
}

/** Et sitat fra siden: formler vises, men * og _ er vanlige tegn. */
export const quoteToHtml = (quote: string) =>
  splitMath(quote)
    .map((p) => (p.math ? mathToHtml(p.tex, p.display) : escapeHtml(p.text)))
    .join('')
