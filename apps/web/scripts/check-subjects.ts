// Sjekker at fagregisteret og filene stemmer overens. Kjøres av `bun run check` og i CI.
//
//  - hvert fag i appen har src/routes/<kode>/route.tsx, src/subjects/<kode>/ og public/<kode>/
//  - ingen mapper for fag som ikke står i registeret
//  - public/ har ingenting på rot utenom forsidens egne filer (ellers vinner de over fagenes rotfiler)
//  - hvert fag i appen har sitt domene i wrangler.jsonc og sitt eget favicon (ikke plassholderen fra malen)
//  - fagkodene er gyldige og unike
//  - hvert fag i appen har LLM-kontekst: src/subjects/<kode>/context.ts, eller en statisk public/<kode>/llms.txt
//  - med context.ts: hver side i src/routes/<kode>/ har en side i konteksten med samme sti, og hver side
//    lar seg lage som markdown under MAX_PAGE_BYTES
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { makeTools, MAX_PAGE_BYTES, renderFull, renderIndex, renderPage, type SubjectContext } from '../src/shared/context/context'
import { subjects } from '../src/subjects'

const web = join(import.meta.dir, '..')
const errors: string[] = []
const ROOT_PUBLIC = new Set(['favicon.svg', 'robots.txt'])

const codes: string[] = subjects.map((s) => s.code)
const app = new Set<string>(subjects.filter((s) => s.kind === 'app').map((s) => s.code))

for (const c of codes) {
  if (!/^[a-z]{2,4}\d{4}$/.test(c)) errors.push(`ugyldig fagkode «${c}» i src/subjects.ts`)
  if (codes.indexOf(c) !== codes.lastIndexOf(c)) errors.push(`${c} står flere ganger i src/subjects.ts`)
}

const dirs = (p: string) => (existsSync(join(web, p)) ? readdirSync(join(web, p), { withFileTypes: true }) : [])
const wrangler = readFileSync(join(web, 'wrangler.jsonc'), 'utf8')

for (const c of app) {
  if (!existsSync(join(web, 'src/routes', c, 'route.tsx'))) errors.push(`${c}: mangler src/routes/${c}/route.tsx`)
  if (!existsSync(join(web, 'src/subjects', c))) errors.push(`${c}: mangler src/subjects/${c}/`)
  if (!existsSync(join(web, 'public', c))) errors.push(`${c}: mangler public/${c}/`)
  const icon = join(web, 'public', c, 'favicon.svg')
  if (!existsSync(icon)) errors.push(`${c}: mangler eget favicon i public/${c}/favicon.svg`)
  else if (readFileSync(icon, 'utf8').includes('plassholder')) errors.push(`${c}: public/${c}/favicon.svg er fortsatt plassholderen fra malen`)
  if (!wrangler.includes(`"${c}.mattepils.no"`)) errors.push(`${c}: mangler "${c}.mattepils.no" i routes i wrangler.jsonc`)
}

for (const d of dirs('src/routes')) if (d.isDirectory() && !app.has(d.name)) errors.push(`src/routes/${d.name}/ hører ikke til et fag i src/subjects.ts`)
for (const d of dirs('src/subjects')) if (d.isDirectory() && !app.has(d.name)) errors.push(`src/subjects/${d.name}/ hører ikke til et fag i src/subjects.ts`)
for (const d of dirs('public')) {
  if (d.isDirectory() ? !app.has(d.name) : !ROOT_PUBLIC.has(d.name)) {
    errors.push(`public/${d.name}: filer for et fag skal ligge i public/<fagkode>/`)
  }
}

/** Stiene en rutemappe gir, i TanStack sin filrutenotasjon: tema.$id.tsx → /tema/$id. */
function routePaths(dir: string): string[] {
  const out: string[] = []
  const walk = (d: string) => {
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.name.startsWith('-')) continue
      const p = join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.tsx?$/.test(e.name) && !/\.test\.tsx?$/.test(e.name)) {
        const segs = relative(dir, p).replace(/\.tsx?$/, '').split(/[/.]/).filter((x) => x !== 'route' && x !== 'index')
        out.push('/' + segs.filter((x) => !x.startsWith('(') && !x.startsWith('_')).join('/'))
      }
    }
  }
  walk(dir)
  return [...new Set(out)]
}

for (const c of app) {
  const ctxFile = join(web, 'src/subjects', c, 'context.ts')
  if (!existsSync(ctxFile)) {
    if (!existsSync(join(web, 'public', c, 'llms.txt'))) errors.push(`${c}: mangler LLM-kontekst (src/subjects/${c}/context.ts)`)
    continue
  }
  const { context } = (await import(ctxFile)) as { context: SubjectContext }
  const pagePaths = new Set(context.pages.map((p) => p.path))
  for (const r of routePaths(join(web, 'src/routes', c))) {
    if (!pagePaths.has(r)) errors.push(`${c}: siden ${r} mangler i context.ts (chatboter får ingenting når lenken limes inn)`)
  }
  const tools = makeTools(`https://${c}.mattepils.no`, async (f) => {
    const p = join(web, 'public', c, f)
    return existsSync(p) ? readFileSync(p, 'utf8') : null
  })
  const tooBig = (what: string, md: string) => {
    const n = new TextEncoder().encode(md).length
    if (n > MAX_PAGE_BYTES) errors.push(`${c}: ${what} er ${Math.round(n / 1000)} kB som markdown (grense ${MAX_PAGE_BYTES / 1000} kB)`)
  }
  tooBig('llms.txt', renderIndex(context, tools))
  for (const page of context.pages) {
    const all = page.path.includes('$') ? (page.list?.() ?? []) : [{}]
    if (page.path.includes('$') && !page.list) errors.push(`${c}: ${page.path} mangler list(), så llms.txt kan ikke lenke til sidene`)
    for (const params of all) {
      const path = page.path.replace(/\$([A-Za-z0-9_]+)/g, (_, k: string) => params[k as keyof typeof params] ?? '')
      const md = await renderPage(context, path, tools)
      if (!md) errors.push(`${c}: ${path} gir ingen markdown`)
      else tooBig(path, md)
    }
  }
  await renderFull(context, tools)
}

if (errors.length) {
  console.error(`check-subjects: ${errors.length} feil\n  ${errors.join('\n  ')}`)
  process.exit(1)
}
console.log(`check-subjects: ${app.size} fag i appen, ${codes.length - app.size} eksterne, alt stemmer`)
