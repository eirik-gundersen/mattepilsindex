// Sjekker at fagregisteret og filene stemmer overens. Kjøres av `bun run check` og i CI.
//
//  - hvert fag i appen har src/routes/<kode>/route.tsx, src/subjects/<kode>/ og public/<kode>/
//  - ingen mapper for fag som ikke står i registeret
//  - public/ har ingenting på rot utenom forsidens egne filer (ellers vinner de over fagenes rotfiler)
//  - hvert fag i appen har sitt domene i wrangler.jsonc
//  - fagkodene er gyldige og unike
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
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
  if (!wrangler.includes(`"${c}.mattepils.no"`)) errors.push(`${c}: mangler "${c}.mattepils.no" i routes i wrangler.jsonc`)
}

for (const d of dirs('src/routes')) if (d.isDirectory() && !app.has(d.name)) errors.push(`src/routes/${d.name}/ hører ikke til et fag i src/subjects.ts`)
for (const d of dirs('src/subjects')) if (d.isDirectory() && !app.has(d.name)) errors.push(`src/subjects/${d.name}/ hører ikke til et fag i src/subjects.ts`)
for (const d of dirs('public')) {
  if (d.isDirectory() ? !app.has(d.name) : !ROOT_PUBLIC.has(d.name)) {
    errors.push(`public/${d.name}: filer for et fag skal ligge i public/<fagkode>/`)
  }
}

if (errors.length) {
  console.error(`check-subjects: ${errors.length} feil\n  ${errors.join('\n  ')}`)
  process.exit(1)
}
console.log(`check-subjects: ${app.size} fag i appen, ${codes.length - app.size} eksterne, alt stemmer`)
