// Sitater: gjør om en markering på siden til tekst som kan lagres, og finner igjen stedet senere.
//
// Siden leses som én lang tekst der hver formel står som $tex$, og hvert tegn husker hvor i DOM-en det kom fra.
// Da kan sitatet både vises (med formler) og letes opp igjen, uten at DOM-en endres. Er teksten på siden endret,
// finnes ikke sitatet, og notatet står bare i panelet.

type Point = { node: Text; offset: number } | { el: Element }
export type Flat = { text: string; points: Point[] }
export type Quote = { quote: string; before: string }

export const MAX_QUOTE = 600
const BEFORE = 40

const SKIP = 'button, textarea, input, select, nav, script, style, svg, iframe, .sr-only'
const BLOCK = /^(DIV|P|LI|UL|OL|H[1-6]|SECTION|ARTICLE|ASIDE|MAIN|DL|DT|DD|TABLE|TR|TD|TH|DETAILS|SUMMARY|FIGURE|BLOCKQUOTE)$/

export function flatten(root: Element): Flat {
  let text = ''
  const points: Point[] = []
  const add = (c: string, p: Point) => {
    const ch = /\s/.test(c) ? ' ' : c
    if (ch === ' ' && (!text || text.endsWith(' '))) return
    text += ch
    points.push(p)
  }
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const t = node as Text
      for (let i = 0; i < t.data.length; i++) add(t.data[i], { node: t, offset: i })
      return
    }
    if (!(node instanceof Element)) return
    if (node.classList.contains('katex')) {
      const tex = node.querySelector('annotation')?.textContent ?? ''
      const d = node.parentElement?.classList.contains('katex-display') ? '$$' : '$'
      for (const c of `${d}${tex.trim()}${d}`) for (const unit of c.split('')) add(unit, { el: node })
      return
    }
    if (node.matches(SKIP)) return
    const block = BLOCK.test(node.tagName) || node.classList.contains('katex-display')
    if (block) add(' ', { el: node })
    node.childNodes.forEach(walk)
    if (block) add(' ', { el: node })
  }
  walk(root)
  return { text, points }
}

const inRange = (range: Range, p: Point) => {
  if ('el' in p) return range.intersectsNode(p.el)
  if (!range.intersectsNode(p.node)) return false
  return range.comparePoint(p.node, p.offset) >= 0 && range.comparePoint(p.node, p.offset + 1) <= 0
}

/** Markeringen som sitat. Formler og ord som er delvis markert, tas med hele. undefined hvis den er tom eller for lang. */
export function captureQuote(root: Element, range: Range): Quote | undefined {
  const { text, points } = flatten(root)
  let from = -1
  let to = -1
  for (let i = 0; i < points.length; i++) {
    // Mellomrom mellom blokker er ikke innhold og skal ikke trekke med seg noe.
    if (text[i] === ' ' || !inRange(range, points[i])) continue
    if (from < 0) from = i
    to = i + 1
  }
  if (from < 0) return undefined
  // Hele ord.
  const letter = (i: number) => i >= 0 && i < points.length && !('el' in points[i]) && /[\p{L}\p{N}]/u.test(text[i])
  while (letter(from) && letter(from - 1)) from--
  while (letter(to - 1) && letter(to)) to++
  if (to - from > MAX_QUOTE) return undefined
  return { quote: text.slice(from, to), before: text.slice(Math.max(0, from - BEFORE), from) }
}

/** Plassen sitatet begynner på. Står det flere steder, velges det der teksten foran ligner mest. -1 hvis det ikke finnes. */
export function matchQuote(text: string, { quote, before }: Quote): number {
  let best = -1
  let bestScore = -1
  for (let i = quote ? text.indexOf(quote) : -1; i >= 0; i = text.indexOf(quote, i + 1)) {
    let score = 0
    while (score < before.length && text[i - 1 - score] === before[before.length - 1 - score]) score++
    if (score > bestScore) [best, bestScore] = [i, score]
  }
  return best
}

export function findQuote({ text, points }: Flat, q: Quote): Range | undefined {
  const at = matchQuote(text, q)
  if (at < 0) return undefined
  const first = points[at]
  const last = points[at + q.quote.length - 1]
  const range = document.createRange()
  if ('el' in first) range.setStartBefore(first.el)
  else range.setStart(first.node, first.offset)
  if ('el' in last) range.setEndAfter(last.el)
  else range.setEnd(last.node, last.offset + 1)
  return range
}
