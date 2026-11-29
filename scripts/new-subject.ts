// Lager et nytt fag i apps/web fra templates/subject.
//
//   bun new-subject tma4130 "Matematikk 4N"
//
// Lager src/routes/<kode>/, src/subjects/<kode>/ og public/<kode>/, legger faget inn i src/subjects.ts
// og legger <kode>.mattepils.no inn i domenelista i wrangler.jsonc. Kjør `bun run check` etterpå.
import { cpSync, existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [code, ...nameParts] = process.argv.slice(2)
const name = nameParts.join(' ').trim()

function fail(msg: string): never {
  console.error(`new-subject: ${msg}`)
  process.exit(1)
}

if (!code || !name) fail('bruk: bun new-subject <fagkode> "<navn>"   f.eks. bun new-subject tma4130 "Matematikk 4N"')
if (!/^[a-z]{2,4}\d{4}$/.test(code)) fail(`«${code}» ser ikke ut som en fagkode. Bruk små bokstaver, f.eks. tma4130.`)
if (/['"`\\]/.test(name)) fail('navnet kan ikke inneholde anførselstegn eller \\')

const root = join(import.meta.dir, '..')
const web = join(root, 'apps/web')
const template = join(root, 'templates/subject')
const registry = join(web, 'src/subjects.ts')
const wrangler = join(web, 'wrangler.jsonc')

if (readFileSync(registry, 'utf8').includes(`code: '${code}'`)) fail(`${code} finnes allerede i src/subjects.ts`)

const targets = {
  routes: join(web, 'src/routes', code),
  subject: join(web, 'src/subjects', code),
  public: join(web, 'public', code),
}
for (const dir of Object.values(targets)) if (existsSync(dir)) fail(`${dir} finnes allerede`)

const vars: Record<string, string> = {
  __CODE__: code,
  __CODE_UPPER__: code.toUpperCase(),
  __NAME__: name,
  __ICON__: code.slice(0, 3).toUpperCase(),
}

function fill(dir: string) {
  for (const entry of readdirSync(dir)) {
    const p = join(dir, entry)
    if (statSync(p).isDirectory()) fill(p)
    else {
      let s = readFileSync(p, 'utf8')
      for (const [k, v] of Object.entries(vars)) s = s.replaceAll(k, v)
      writeFileSync(p, s)
    }
  }
}

for (const [part, dir] of Object.entries(targets)) {
  cpSync(join(template, part), dir, { recursive: true })
  fill(dir)
}

// Fagregisteret: nytt fag øverst blant fagene i appen.
const reg = readFileSync(registry, 'utf8')
const marker = 'export const subjects = [\n'
if (!reg.includes(marker)) fail('fant ikke subjects-lista i src/subjects.ts')
writeFileSync(registry, reg.replace(marker, `${marker}  { code: '${code}', name: '${name}', kind: 'app' },\n`))

// Domenet: legges i den utkommenterte lista til overgangen er gjort, ellers i den aktive.
const lines = readFileSync(wrangler, 'utf8').split('\n')
const at = lines.findIndex((l) => l.includes('"pattern": "mattepils.no"'))
if (at < 0) fail('fant ikke mattepils.no i routes i wrangler.jsonc')
const lead = lines[at].slice(0, lines[at].indexOf('{'))
lines.splice(at + 1, 0, `${lead}{ "pattern": "${code}.mattepils.no", "custom_domain": true },`)
writeFileSync(wrangler, lines.join('\n'))

console.log(`Laget ${code.toUpperCase()} (${name}):
  apps/web/src/routes/${code}/      sidene
  apps/web/src/subjects/${code}/    komponenter, data, lager og CSS
  apps/web/public/${code}/          statiske filer (bilder) og favicon.svg, som er en plassholder til du lager et eget

Neste: cd apps/web && bun run dev, og åpne http://${code}.localhost:3000
Sjekk før commit: bun run check && bun run build`)
