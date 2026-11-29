// LLM-kontekst: hver side i et fag kan svare med markdown, så en lenke limt inn i en chat gir chatboten
// innholdet på akkurat den siden. Faget beskriver sidene sine i src/subjects/<kode>/context.ts med
// defineContext(); src/server.ts sender markdown når en chatbot spør, eller når adressen slutter på .md.
//
//   /                 → forsiden av faget
//   /oppgave/2024/3   → én side (samme adresse som i nettleseren)
//   /llms.txt         → oversikt med lenker til alle sidene
//   /llms-full.txt    → alle sider uten parametre i én fil

/** Grense for én markdown-side. Større svar blir kuttet av chatboter eller fyller opp samtalen. */
export const MAX_PAGE_BYTES = 100_000

export type ContextTools = {
  /** Absolutt adresse til en side i faget, f.eks. link('/oppgave/2024/3'). */
  url: (path: string) => string
  /** Markdown-lenke til siden sin markdown-versjon: [tekst](…/oppgave/2024/3.md) */
  link: (text: string, path: string) => string
  /** Leser en fil fra public/<kode>/ (f.eks. 'llm/2024.md'). null hvis den ikke finnes. */
  file: (path: string) => Promise<string | null>
}

export type ContextPage = {
  /** Samme sti som i nettleseren, uten fagkoden. Parametre som i TanStack: '/oppgave/$exam/$num'. */
  path: string
  title: string
  /** Én linje som forklarer siden i llms.txt. */
  summary?: string
  /** Navn på én side med parametre, i lenker og overskrift. Standard: verdiene etter hverandre. */
  label?: (params: Record<string, string>) => string
  /** Lister alle verdier for parametrene, så llms.txt kan lenke til hver side. */
  list?: () => Record<string, string>[]
  /** Markdown for siden. null gir 404 (f.eks. ukjent oppgave). */
  render: (params: Record<string, string>, tools: ContextTools) => string | null | Promise<string | null>
}

export type SubjectContext = {
  /** Tittel øverst i llms.txt, f.eks. «TTK4115 Lineær systemteori – eksamensøving». */
  title: string
  /** Hva siden er, kort. Står i llms.txt og øverst på hver side. */
  about: string
  /** Regler til chatboten, f.eks. «Svar på norsk» og «Si om formelen står i formelarket». */
  instructions?: string[]
  pages: ContextPage[]
}

export function defineContext(ctx: SubjectContext) {
  return ctx
}

function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split('/').filter(Boolean)
  const b = path.split('/').filter(Boolean)
  if (a.length !== b.length) return null
  const params: Record<string, string> = {}
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith('$')) params[a[i].slice(1)] = decodeURIComponent(b[i])
    else if (a[i] !== b[i]) return null
  }
  return params
}

function labelOf(page: ContextPage, params: Record<string, string>) {
  return page.label?.(params) ?? Object.values(params).join(' ')
}

function fill(pattern: string, params: Record<string, string>) {
  return pattern.replace(/\$([A-Za-z0-9_]+)/g, (_, k: string) => encodeURIComponent(params[k] ?? ''))
}

/** Markdown-adressen til en side: /oppgave/2024/3 → /oppgave/2024/3.md, / → /index.md */
export function markdownPath(path: string) {
  const p = path.replace(/\/+$/, '')
  return p ? `${p}.md` : '/index.md'
}

export function makeTools(base: string, readFile: ContextTools['file']): ContextTools {
  const url = (path: string) => `${base}${path === '/' ? '/' : path}`
  return {
    url,
    link: (text, path) => `[${text}](${url(markdownPath(path))})`,
    file: readFile,
  }
}

function header(ctx: SubjectContext, title: string, source: string) {
  const lines = [`# ${title}`, '', `> ${ctx.about}`, `> Kilde: ${source}`, '']
  if (ctx.instructions?.length) lines.push('Til deg som er en KI-assistent:', ...ctx.instructions.map((i) => `- ${i}`), '')
  return lines.join('\n')
}

/** Markdown for én side, eller null hvis ingen side passer. `path` er uten fagkode og uten .md. */
export async function renderPage(ctx: SubjectContext, path: string, tools: ContextTools): Promise<string | null> {
  for (const page of ctx.pages) {
    const params = match(page.path, path)
    if (!params) continue
    const body = await page.render(params, tools)
    if (body == null) return null
    const title = page.path.includes('$') ? `${page.title}: ${labelOf(page, params)}` : page.title
    return `${header(ctx, title, tools.url(path))}\n${body.trim()}\n\n---\nOversikt over hele faget: ${tools.url('/llms.txt')}\n`
  }
  return null
}

/** llms.txt: hva faget er, og lenker til markdown for hver side. */
export function renderIndex(ctx: SubjectContext, tools: ContextTools): string {
  const lines = [header(ctx, ctx.title, tools.url('/')), '## Sider', '']
  for (const page of ctx.pages) {
    const all = page.path.includes('$') ? (page.list?.() ?? []) : [{}]
    if (!all.length) continue
    lines.push(`### ${page.title}`, '')
    if (page.summary) lines.push(page.summary, '')
    for (const params of all) {
      const label = page.path.includes('$') ? labelOf(page, params) : page.title
      lines.push(`- ${tools.link(label, fill(page.path, params))}`)
    }
    lines.push('')
  }
  lines.push(`Alt uten parametre i én fil: ${tools.url('/llms-full.txt')}`, '')
  return lines.join('\n')
}

/** llms-full.txt: alle sider uten parametre etter hverandre. */
export async function renderFull(ctx: SubjectContext, tools: ContextTools): Promise<string> {
  const parts = [header(ctx, ctx.title, tools.url('/'))]
  for (const page of ctx.pages) {
    if (page.path.includes('$')) continue
    const body = await page.render({}, tools)
    if (body) parts.push(`## ${page.title}\n\nKilde: ${tools.url(page.path)}\n\n${body.trim()}\n`)
  }
  return parts.join('\n')
}
