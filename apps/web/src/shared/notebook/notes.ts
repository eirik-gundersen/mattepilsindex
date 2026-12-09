// Notater fra andre steder i faget (sidenotater og videonotater) som blokker i notatboka. Brukes av samlingen på
// notatsidene (NotesRail.tsx): «Sett inn», dra inn i teksten og «Lag side».
import { formatTime } from '#/shared/video/time'
import { textToBlocks, textToInline, type Block, type Inline } from './pages'

const txt = (text: string): Inline => ({ type: 'text', text, styles: {} })
export const link = (text: string, href: string): Inline => ({ type: 'link', href, content: [txt(text)] })

/** Et sidenotat: sitatet og teksten. */
export function sideNoteBlocks(n: { quote?: string; text: string }): Block[] {
  return [...(n.quote ? [{ type: 'quote', content: textToInline(n.quote) }] : []), ...textToBlocks(n.text)]
}

/**
 * Et videonotat: lenke til tidspunktet først i avsnittet, så teksten. `href` er den interne stien uten fag, f.eks.
 * «/video/f4?t=90». Med `title` står videoen i lenken, så notatet gir mening alene.
 */
export function commentBlocks(c: { at?: number; text: string }, href: string, title?: string): Block[] {
  const label = [c.at === undefined ? '' : formatTime(c.at), title ?? ''].filter(Boolean).join(' · ') || 'Video'
  const [first, ...rest] = textToBlocks(c.text)
  const head = link(label, href)
  if (first?.type === 'paragraph' && Array.isArray(first.content)) return [{ type: 'paragraph', content: [head, txt('  '), ...first.content] }, ...rest]
  return [{ type: 'paragraph', content: [head] }, ...(first ? [first] : []), ...rest]
}

/** Overskrift med lenke, og blokkene under. Til «Lag side». */
export const section = (title: string, href: string, blocks: Block[]): Block[] => [{ type: 'heading', props: { level: 2 }, content: [link(title, href)] }, ...blocks]
