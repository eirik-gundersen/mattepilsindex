// Editoren for én notatside (BlockNote, med Mantine som UI). Lastes bare på notatsidene, aldri på serveren.
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import { filterSuggestionItems, insertOrUpdateBlockForSlashMenu } from '@blocknote/core'
import { no as nb } from '@blocknote/core/locales'
import { BlockNoteView } from '@blocknote/mantine'
import { SuggestionMenuController, getDefaultReactSlashMenuItems, useCreateBlockNote, type DefaultReactSuggestionItem } from '@blocknote/react'
import type { Transaction } from 'prosemirror-state'
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { shareToChat } from '#/chat/snapshot'
import { formatLatex } from '#/shared/latex/LatexButton'
import { UNTITLED, type Notebook, type NotePage } from './pages'
import { schema, type NotesEditor } from './schema'
import { SnapshotTooLargeError, snapshotOf } from './snapshot'
import { splitMath } from './splitMath'
import { useDark } from './useDark'
import { noSuggestions } from '#/shared/noSuggestions'

const SAVE_MS = 400

export type EditorLink = { title: string; href: string; group: string; aliases?: string[] }

type EditorProps = {
  page: NotePage
  notebook: Notebook
  links?: EditorLink[]
  onFirstWrite?: () => void
  onInsertDrop?: () => void
  shareClassName?: string
}

export default function Editor({ page, notebook, links, onFirstWrite, onInsertDrop, shareClassName }: EditorProps) {
  const { files, savePage, onInsert, BLOCKS_MIME } = notebook
  const [sharing, setSharing] = useState(false)
  const [formatting, setFormatting] = useState(false)
  const [message, setMessage] = useState('')
  const dictionary = useMemo(() => ({
    ...nb,
    placeholders: {
      ...nb.placeholders,
      default: links ? 'Skriv, eller trykk «/» for blokker og «@» for lenker' : 'Skriv, eller trykk «/» for blokker',
    },
  }), [links])
  const editor = useCreateBlockNote({
    schema,
    dictionary,
    domAttributes: { editor: noSuggestions },
    initialContent: page.blocks.length ? (page.blocks as NotesEditor['document']) : undefined,
    uploadFile: (file) => files.save(file, file.name),
    resolveFileUrl: (url) => files.url(url),
    pasteHandler: ({ event, editor, defaultPasteHandler }) => pasteMath(event, editor as NotesEditor) || defaultPasteHandler(),
  })
  const dark = useDark()

  // Lagre litt etter siste endring, og med en gang når man forlater siden.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pending = useRef(false)
  const written = useRef(false)
  const flush = () => {
    clearTimeout(timer.current)
    if (!pending.current) return
    pending.current = false
    savePage(page.id, { blocks: editor.document })
  }
  useEffect(() => {
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Notater fra samlingen settes inn som hele blokker. Et tomt avsnitt byttes ut.
  const lastBlock = useRef<string | null>(null)
  function place(input: unknown, near?: string | null, where: 'before' | 'after' = 'after') {
    const blocks = input as NotesEditor['document']
    const doc = editor.document
    const at = (near && editor.getBlock(near)) || doc[doc.length - 1]
    if (!at || !blocks.length) return
    const empty = at.type === 'paragraph' && Array.isArray(at.content) && at.content.length === 0
    const inserted = empty ? editor.replaceBlocks([at], blocks).insertedBlocks : editor.insertBlocks(blocks, at, where)
    const last = inserted[inserted.length - 1]
    if (!last) return
    lastBlock.current = last.id
    try {
      editor.setTextCursorPosition(last, 'end')
    } catch {}
    editor.focus()
  }
  // «Sett inn»: etter blokken man sist var i, eller nederst.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => onInsert((blocks) => place(blocks, lastBlock.current)), [editor])
  // Dra og slipp: før eller etter blokken notatet slippes på, etter hvilken halvdel av den.
  function drop(e: DragEvent) {
    const raw = e.dataTransfer.getData(BLOCKS_MIME)
    if (!raw) return
    e.preventDefault()
    e.stopPropagation()
    onInsertDrop?.()
    const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-node-type="blockContainer"]')
    const box = el?.getBoundingClientRect()
    try {
      place(JSON.parse(raw), el?.getAttribute('data-id'), box && e.clientY < box.top + box.height / 2 ? 'before' : 'after')
    } catch {}
  }

  async function share() {
    setMessage('')
    const blocks = editor.document
    const title = page.title.trim()
    if (!title && blocks.every((b) => b.type === 'paragraph' && b.content.every((item) => item.type === 'text' && !item.text.trim()) && !b.children.length)) {
      setMessage('Siden er tom.')
      return
    }

    setSharing(true)
    try {
      shareToChat(await snapshotOf({ title: title || UNTITLED, icon: page.icon, blocks }, files))
    } catch (error) {
      setMessage(error instanceof SnapshotTooLargeError ? 'Siden er for stor til å deles.' : 'Kunne ikke dele siden.')
    } finally {
      setSharing(false)
    }
  }

  return (
    <div className="nb" onDropCapture={drop}>
      <div className="nb-share">
        <span role="status">{message}</span>
        <button
          type="button"
          className={shareClassName}
          disabled={formatting}
          title="Gjør matte skrevet som tekst om til formler, i hele siden eller i blokkene du har markert. Ctrl/⌘ + Z angrer."
          onMouseDown={(e) => e.preventDefault()}
          onClick={async () => {
            setFormatting(true)
            await latexBlocks(editor, setMessage)
            setFormatting(false)
          }}
        >
          {formatting ? 'Formaterer …' : 'Formater i LaTeX'}
        </button>
        <button type="button" className={shareClassName} disabled={sharing} onClick={share}>
          {sharing ? 'Gjør klar …' : 'Del i chatten'}
        </button>
      </div>
      <Title page={page} onChange={(title) => savePage(page.id, { title })} onEnter={() => editor.focus()} />
      <BlockNoteView
        editor={editor}
        theme={dark ? 'dark' : 'light'}
        slashMenu={false}
        onSelectionChange={() => {
          lastBlock.current = editor.getTextCursorPosition().block.id
        }}
        onChange={() => {
          if (!written.current) {
            written.current = true
            onFirstWrite?.()
          }
          pending.current = true
          clearTimeout(timer.current)
          timer.current = setTimeout(flush, SAVE_MS)
        }}
      >
        <SuggestionMenuController triggerCharacter="/" shouldOpen={atWordStart} getItems={async (q) => filterSuggestionItems(slashItems(editor, setMessage), q)} />
        {links && (
          <SuggestionMenuController
            triggerCharacter="@"
            shouldOpen={atWordStart}
            getItems={async (q) => filterSuggestionItems(links.map(({ href, ...item }) => ({
              ...item,
              onItemClick: () => editor.insertInlineContent([{ type: 'link', href, content: item.title }, ' ']),
            })), q).slice(0, 30)}
          />
        )}
      </BlockNoteView>
    </div>
  )
}

function Title({ page, onChange, onEnter }: { page: NotePage; onChange: (title: string) => void; onEnter: () => void }) {
  const [title, setTitle] = useState(page.title)
  const ref = useRef<HTMLTextAreaElement>(null)
  // Ny side: start i tittelen.
  useEffect(() => {
    if (!page.title && !page.blocks.length) ref.current?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <textarea
      ref={ref}
      className="nb-title"
      {...noSuggestions}
      rows={1}
      value={title}
      placeholder={UNTITLED}
      aria-label="Tittel"
      maxLength={200}
      onChange={(e) => {
        const t = e.target.value.replace(/\n/g, '')
        setTitle(t)
        onChange(t)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === 'ArrowDown') {
          e.preventDefault()
          onEnter()
        }
      }}
    />
  )
}

/**
 * Menyene («/» og «@») åpnes bare først i en blokk eller etter mellomrom. Ellers åpnet «/» i 1/RC menyen midt i en
 * formel, og Enter valgte et menypunkt i stedet for å lage ny linje.
 */
function atWordStart(tr: Transaction): boolean {
  const { $from } = tr.selection
  if ($from.parentOffset === 0) return true
  return /\s/.test($from.parent.textBetween($from.parentOffset - 1, $from.parentOffset, undefined, '\ufffc'))
}

function slashItems(editor: NotesEditor, say: (message: string) => void): DefaultReactSuggestionItem[] {
  const formula: DefaultReactSuggestionItem = {
    title: 'Formel',
    subtext: 'Formel på egen linje, i TeX',
    aliases: ['formel', 'ligning', 'math', 'tex', 'latex', '$$'],
    group: 'Formler',
    icon: <span className="nb-icon">∑</span>,
    onItemClick: () => insertOrUpdateBlockForSlashMenu(editor, { type: 'formula' }),
  }
  const inline: DefaultReactSuggestionItem = {
    title: 'Formel i teksten',
    subtext: 'Eller skriv $x^2$ rett i teksten',
    aliases: ['inline', 'formel', 'math', '$'],
    group: 'Formler',
    icon: <span className="nb-icon">x²</span>,
    onItemClick: () => editor.insertInlineContent([{ type: 'math', props: { tex: '' } }]),
  }
  const latex: DefaultReactSuggestionItem = {
    title: 'Formater i LaTeX',
    subtext: 'AI gjør matte i blokken om til formler',
    aliases: ['latex', 'formater', 'ai', 'tex', 'formel'],
    group: 'Formler',
    icon: <span className="nb-icon">✨</span>,
    onItemClick: () => void latexBlock(editor, say),
  }
  return [...getDefaultReactSlashMenuItems(editor), formula, inline, latex]
}

// ── Formater i LaTeX ──
// Blokken der markøren står, sendes som tekst med formler som $…$ og markdown for fet, kursiv, kode og lenker. Svaret
// leses inn igjen som ved innliming, og erstatter blokken. Ctrl/⌘+Z angrer, som alt annet i editoren.
type Inline = { type: string; text?: string; styles?: Record<string, unknown>; href?: string; content?: Inline[]; props?: { tex?: string } }

const BT = String.fromCharCode(96)

function inlineToText(items: Inline[]): string {
  return items
    .map((c) => {
      if (c.type === 'math') return `$${c.props?.tex ?? ''}$`
      if (c.type === 'link') return `[${inlineToText(c.content ?? [])}](${c.href ?? ''})`
      if (c.type !== 'text') return ''
      let t = c.text ?? ''
      if (c.styles?.code) t = BT + t + BT
      if (c.styles?.bold) t = `**${t}**`
      if (c.styles?.italic) t = `*${t}*`
      return t
    })
    .join('')
}

type Target = { id: string; type: string; text: string }

/** Ser ut som matte: tegn som = ^ _ / < >, tall og bokstaver sammen (f0, 2x) eller greske bokstaver skrevet som ord. */
const MATHY = /[=^_/<>]|\d[a-z]|[a-z]\d|\b(pi|omega|alpha|beta|gamma|theta|lambda|tau|phi|sigma|delta|mu|sqrt|integral\w*|sum)\b/i

/** Blokker med tekst, i rekkefølge, også de som ligger under andre blokker. */
function textBlocks(blocks: readonly AnyBlock[]): Target[] {
  return blocks.flatMap((b): Target[] => {
    const own = Array.isArray(b.content) ? [{ id: b.id, type: b.type, text: inlineToText(b.content as Inline[]) }] : []
    return [...own, ...textBlocks(b.children as AnyBlock[])]
  })
}

/** Teksten per kall: godt under grensen på serveren (MAX_LATEX_INPUT). */
const BATCH_CHARS = 3500

/**
 * Formaterer de markerte blokkene, eller hele siden. Én linje per blokk, i så få kall som mulig, og bare blokker som
 * ser ut til å ha matte. Svaret må ha like mange linjer; da byttes innholdet i hver blokk som er endret, i én
 * endring som Ctrl/⌘ + Z angrer.
 */
async function latexBlocks(editor: NotesEditor, say: (message: string) => void) {
  const selected = editor.getSelection()?.blocks
  const scope = selected?.length ? selected : editor.document
  const targets = textBlocks(scope).filter((t) => t.text.trim() && !t.text.includes('\n') && MATHY.test(t.text.replace(/\$[^$]*\$/g, '')))
  if (!targets.length) return say(selected?.length ? 'Fant ingen matte i det du har markert.' : 'Fant ingen matte på siden.')

  const batches: Target[][] = [[]]
  for (const t of targets) {
    const cur = batches[batches.length - 1]
    if (cur.length && cur.reduce((n, x) => n + x.text.length + 1, 0) + t.text.length > BATCH_CHARS) batches.push([t])
    else cur.push(t)
  }

  const changes: { target: Target; text: string }[] = []
  for (const [i, batch] of batches.entries()) {
    say(batches.length > 1 ? `Formaterer (${i + 1} av ${batches.length}) …` : 'Formaterer …')
    const r = await formatLatex(batch.map((t) => t.text).join('\n'))
    if ('error' in r) return say(r.error)
    const lines = r.text.split('\n')
    if (lines.length !== batch.length) return say('AI-en endret linjene, så ingenting er byttet. Marker færre blokker og prøv igjen.')
    batch.forEach((target, j) => {
      if (lines[j].trim() && lines[j] !== target.text) changes.push({ target, text: lines[j] })
    })
  }
  if (!changes.length) return say('Fant ingen matte å formatere.')

  let done = 0
  editor.transact(() => {
    for (const { target, text } of changes) {
      if (!editor.getBlock(target.id)) continue
      const [first] = blocksFromText(editor, text) as unknown as Loose[]
      if (!first) continue
      if (first.type === 'formula' && target.type === 'paragraph') editor.updateBlock(target.id, { type: 'formula', props: first.props } as never)
      else if (Array.isArray(first.content)) editor.updateBlock(target.id, { content: first.content } as never)
      else continue
      done++
    }
  })
  say(done ? `Formaterte ${done} ${done === 1 ? 'blokk' : 'blokker'}. Ctrl/⌘ + Z angrer.` : 'Fant ingen matte å formatere.')
}

async function latexBlock(editor: NotesEditor, say: (message: string) => void) {
  const block = editor.getTextCursorPosition().block
  if (!Array.isArray(block.content)) return say('Denne blokken kan ikke formateres.')
  const text = inlineToText(block.content as Inline[])
  if (!text.trim()) return say('Blokken er tom. Skriv matten først, og velg så «Formater i LaTeX».')
  say('Formaterer …')
  const r = await formatLatex(text)
  if ('error' in r) return say(r.error)
  if (r.text === text) return say('Fant ingen matte å formatere.')
  const blocks = blocksFromText(editor, r.text)
  if (!blocks.length || !editor.getBlock(block.id)) return say('Kunne ikke sette inn svaret.')
  // Ett avsnitt tilbake: behold blokktypen (overskrift, punkt) og det som ligger under blokken.
  const [first, ...rest] = blocks as unknown as Loose[]
  const keep = first.type === 'paragraph' && block.type !== 'paragraph' ? { ...first, type: block.type, props: block.props } : first
  editor.replaceBlocks([block.id], [{ ...keep, children: [...keep.children, ...(block.children as unknown as Loose[])] }, ...rest] as unknown as AnyBlock[])
  say('Formatert. Ctrl/⌘ + Z angrer.')
}

// ── Lime inn tekst med formler ──
// Svar fra en chatbot har formler som $…$ eller \(…\), ofte escapet. Teksten leses som markdown med formlene byttet
// ut med plassholdere, så markdown-tolkningen ikke ødelegger dem, og så settes formlene inn igjen.
const HAS_MATH = /\$[^$\n]+\$|\\\(|\\\[/
const HOLD = /ZQX([BI])(\d+)QZ/g

function pasteMath(event: ClipboardEvent, editor: NotesEditor): boolean {
  const data = event.clipboardData
  if (!data || data.files.length || data.types.includes('blocknote/html')) return false
  const text = data.getData('text/plain')
  const html = data.getData('text/html')
  if (!HAS_MATH.test(text) || (html && !html.includes('katex'))) return false

  const blocks = blocksFromText(editor, text)
  if (!blocks.length) return false
  const cur = editor.getTextCursorPosition().block
  const empty = Array.isArray(cur.content) && cur.content.length === 0
  if (empty) editor.replaceBlocks([cur], blocks)
  else editor.insertBlocks(blocks, cur, 'after')
  return true
}

/** Tekst med formler og markdown til blokker. */
function blocksFromText(editor: NotesEditor, text: string): AnyBlock[] {
  const parts = splitMath(text)
  const texs: string[] = []
  const md = parts
    .map((p) => {
      if (!p.math) return p.text
      texs.push(p.tex)
      return p.display ? `\n\nZQXB${texs.length - 1}QZ\n\n` : `ZQXI${texs.length - 1}QZ`
    })
    .join('')
  return editor.tryParseMarkdownToBlocks(md).map((b) => withMath(b, texs))
}

type AnyBlock = NotesEditor['document'][number]
// Løse typer: blokkene bygges om her, og editoren sjekker dem når de settes inn.
type Item = { type: string; text?: string; content?: Item[]; [k: string]: unknown }
type Loose = { type: string; props?: object; content?: unknown; children: Loose[] }

function withMath(block: AnyBlock, texs: string[]): AnyBlock {
  return fixBlock(block as unknown as Loose, texs) as unknown as AnyBlock
}

function fixBlock(block: Loose, texs: string[]): Loose {
  const b: Loose = { ...block, children: block.children.map((c) => fixBlock(c, texs)) }
  if (!Array.isArray(b.content)) return b
  const content = b.content as Item[]
  // Formel alene i et avsnitt: egen formelblokk.
  const only = content.length === 1 && content[0].type === 'text' ? /^\s*ZQXB(\d+)QZ\s*$/.exec(content[0].text ?? '') : null
  if (only && b.type === 'paragraph') return { type: 'formula', props: { tex: texs[+only[1]] }, children: b.children }
  return { ...b, content: fixItems(content, texs) }
}

function fixItems(items: Item[], texs: string[]): Item[] {
  return items.flatMap((c): Item[] => {
    if (c.type === 'link') return [{ ...c, content: fixItems(c.content ?? [], texs) }]
    if (c.type !== 'text' || !c.text) return [c]
    const out: Item[] = []
    let last = 0
    for (const m of c.text.matchAll(HOLD)) {
      if (m.index > last) out.push({ ...c, text: c.text.slice(last, m.index) })
      out.push({ type: 'math', props: { tex: texs[+m[2]] } })
      last = m.index + m[0].length
    }
    if (last < c.text.length) out.push({ ...c, text: c.text.slice(last) })
    return out
  })
}
