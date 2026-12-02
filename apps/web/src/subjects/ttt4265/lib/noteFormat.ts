// Notattekst til HTML: TeX mellom $…$, $$…$$, \(…\) eller \[…\], og **fet**, *kursiv*, `kode`, «- » og # overskrift.
// Tekst limt inn fra en chat er ofte markdown-escapet (\\[ for \[, \_ for _, \\, for \,). Det ryddes opp her.
// Alt annet escapes. Hentet fra «Husk» i TMA4420 (sites/tma4420/src/lib/note-format.ts).
import katex from 'katex'

import { splitMath } from '#/shared/notebook/splitMath'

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

/** En $…$ som står alene på linja (bare mellomrom rundt): vises i full størrelse, så brøker og røtter ikke krymper. */
function alone(parts: ReturnType<typeof splitMath>, i: number) {
  const prev = parts[i - 1]
  const next = parts[i + 1]
  const startsLine = !prev || (!prev.math && /(^|\n)[ \t]*$/.test(prev.text))
  const endsLine = !next || (!next.math && /^[ \t]*(\n|$)/.test(next.text))
  return startsLine && endsLine
}

/** Til en beholder med `white-space: pre-line`. */
export function noteToHtml(src: string) {
  const parts = splitMath(src.replace(/\r\n?/g, '\n'))
  return parts
    .map((p, i) => {
      if (p.math) return mathToHtml(alone(parts, i) && !p.display ? `\\displaystyle ${p.tex}` : p.tex, p.display)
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
