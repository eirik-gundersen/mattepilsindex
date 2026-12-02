// Editoren for én notatside (BlockNote, med Mantine som UI). Lastes bare på notatsidene, aldri på serveren.
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import { filterSuggestionItems, insertOrUpdateBlockForSlashMenu } from '@blocknote/core'
import { no as nb } from '@blocknote/core/locales'
import { BlockNoteView } from '@blocknote/mantine'
import { SuggestionMenuController, getDefaultReactSlashMenuItems, useCreateBlockNote, type DefaultReactSuggestionItem } from '@blocknote/react'
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { chapters } from '../../data/pensum'
import { topics } from '../../data/topics'
import { splitMath } from '../../lib/noteFormat'
import { savePage, type NotePage } from '../../lib/pages'
import { files } from '../../lib/store'
import { schema, type NotesEditor } from './schema'

const SAVE_MS = 400

const dictionary = {
  ...nb,
  placeholders: { ...nb.placeholders, default: 'Skriv, eller trykk «/» for blokker og «@» for temaer' },
}

export default function Editor({ page }: { page: NotePage }) {
  const editor = useCreateBlockNote({
    schema,
    dictionary,
    initialContent: page.blocks.length ? (page.blocks as NotesEditor['document']) : undefined,
    uploadFile: (file) => files.save(file, file.name),
    resolveFileUrl: (url) => files.url(url),
    pasteHandler: ({ event, editor, defaultPasteHandler }) => pasteMath(event, editor as NotesEditor) || defaultPasteHandler(),
  })
  const dark = useDark()

  // Lagre litt etter siste endring, og med en gang når man forlater siden.
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pending = useRef(false)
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

  const links = useMemo(() => topicLinks(editor), [editor])

  return (
    <div className="nb">
      <Title page={page} onEnter={() => editor.focus()} />
      <BlockNoteView
        editor={editor}
        theme={dark ? 'dark' : 'light'}
        slashMenu={false}
        onChange={() => {
          pending.current = true
          clearTimeout(timer.current)
          timer.current = setTimeout(flush, SAVE_MS)
        }}
      >
        <SuggestionMenuController triggerCharacter="/" getItems={async (q) => filterSuggestionItems(slashItems(editor), q)} />
        <SuggestionMenuController triggerCharacter="@" getItems={async (q) => filterSuggestionItems(links, q).slice(0, 30)} />
      </BlockNoteView>
      <CopyMarkdown editor={editor} title={page.title} />
    </div>
  )
}

function Title({ page, onEnter }: { page: NotePage; onEnter: () => void }) {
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
      rows={1}
      value={title}
      placeholder="Uten tittel"
      aria-label="Tittel"
      maxLength={200}
      onChange={(e) => {
        const t = e.target.value.replace(/\n/g, '')
        setTitle(t)
        savePage(page.id, { title: t })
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

function slashItems(editor: NotesEditor): DefaultReactSuggestionItem[] {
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
  return [...getDefaultReactSlashMenuItems(editor), formula, inline]
}

/** «@» gir lenker til temaene og pensumkapitlene. */
function topicLinks(editor: NotesEditor): DefaultReactSuggestionItem[] {
  const link = (title: string, href: string) => () => editor.insertInlineContent([{ type: 'link', href, content: title }, ' '])
  return [
    ...topics.map((t) => ({
      title: `${t.id}. ${t.title}`,
      aliases: [t.id],
      group: 'Temaer',
      onItemClick: link(`${t.id}. ${t.title}`, `/tema/${t.id}`),
    })),
    ...chapters.map((c) => ({ title: c.title, group: 'Pensum', onItemClick: link(c.title, `/pensum/${c.id}`) })),
  ]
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

  const parts = splitMath(text)
  const texs: string[] = []
  const md = parts
    .map((p) => {
      if (!p.math) return p.text
      texs.push(p.tex)
      return p.display ? `\n\nZQXB${texs.length - 1}QZ\n\n` : `ZQXI${texs.length - 1}QZ`
    })
    .join('')
  const blocks = editor.tryParseMarkdownToBlocks(md).map((b) => withMath(b, texs))
  if (!blocks.length) return false
  const cur = editor.getTextCursorPosition().block
  const empty = Array.isArray(cur.content) && cur.content.length === 0
  if (empty) editor.replaceBlocks([cur], blocks)
  else editor.insertBlocks(blocks, cur, 'after')
  return true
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

// ── Kopiere til en chat ──
function withoutImages(blocks: Loose[]): Loose[] {
  return blocks.map((b) => {
    const props = (b.props ?? {}) as { url?: string; name?: string; caption?: string }
    if (typeof props.url === 'string' && props.url.startsWith('fil:')) {
      const name = props.caption || props.name
      return { type: 'paragraph', content: `[bilde${name ? `: ${name}` : ''}]`, children: withoutImages(b.children) }
    }
    return { ...b, children: withoutImages(b.children) }
  })
}

function CopyMarkdown({ editor, title }: { editor: NotesEditor; title: string }) {
  const [done, setDone] = useState(false)
  async function copy() {
    // Bilder i nettleseren kan ikke deles. De blir en linje med navnet, og lastes ikke under konverteringen.
    const md = editor.blocksToMarkdownLossy(withoutImages(editor.document as unknown as Loose[]) as unknown as NotesEditor['document'])
    const origin = location.origin
    const text = `# ${title || 'Notater'}\n\n${md.replace(/\]\((\/[^)]*)\)/g, `](${origin}$1)`)}`
    try {
      await navigator.clipboard.writeText(text)
      setDone(true)
      setTimeout(() => setDone(false), 2000)
    } catch {}
  }
  return (
    <div className="nb-foot">
      <button type="button" className="btn btn-sm" onClick={copy}>
        {done ? 'Kopiert' : 'Kopier som markdown til en chat'}
      </button>
    </div>
  )
}

function useDark() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia('(prefers-color-scheme: dark)')
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia('(prefers-color-scheme: dark)').matches,
    () => false,
  )
}
