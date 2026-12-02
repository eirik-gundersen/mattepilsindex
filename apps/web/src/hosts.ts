// Subdomene ↔ rutemappe. ttk4115.mattepils.no/flervalg er internt /ttk4115/flervalg.
//
// Kjente basedomener er mattepils.no og localhost (dev: ttk4115.localhost:3000).
// På andre verter (workers.dev-forhåndsvisning) skjer ingen omskriving: der nås fagene som /ttk4115/…
import type { LocationRewrite } from '@tanstack/react-router'
import { appSubjects, getSubject, ROOT_DOMAIN, subjectUrl } from './subjects'

/** Gamle adresser som skal over til ny. Brukes av src/server.ts. */
export const LEGACY_HOSTS: Record<string, string> = { ttk: 'ttk4115' }

export type HostInfo = {
  /** mattepils.no eller localhost:<port>. null på ukjente verter. */
  base: string | null
  /** Første ledd av vertsnavnet, f.eks. 'ttk4115', 'ttk' eller 'www'. null på rotdomenet. */
  sub: string | null
  /** Faget i denne appen som verten tilhører. */
  subject: string | null
}

export function parseHost(host: string): HostInfo {
  const [hostname, port] = host.toLowerCase().split(':')
  let base: string | null = null
  let rest = ''
  if (hostname === ROOT_DOMAIN || hostname.endsWith(`.${ROOT_DOMAIN}`)) {
    base = ROOT_DOMAIN
    rest = hostname.slice(0, -ROOT_DOMAIN.length)
  } else if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    base = port ? `localhost:${port}` : 'localhost'
    rest = hostname.slice(0, -'localhost'.length)
  }
  const sub = rest ? rest.slice(0, -1) : null
  return { base, sub, subject: sub && appSubjects.includes(sub) ? sub : null }
}

/** Domenet en cookie deles på, eller null når verten ikke hører til mattepils.no. */
export function cookieDomain(hostname: string) {
  const h = hostname.toLowerCase()
  return h === ROOT_DOMAIN || h.endsWith(`.${ROOT_DOMAIN}`) ? ROOT_DOMAIN : null
}

/** Faget som en intern sti hører til: /ttk4115/flervalg → 'ttk4115'. */
export function subjectOfPath(pathname: string) {
  const first = pathname.split('/')[1] ?? ''
  return appSubjects.includes(first) ? first : null
}

function stripSubject(pathname: string, code: string) {
  const rest = pathname.slice(code.length + 1)
  return rest === '' ? '/' : rest
}

export const hostRewrite: LocationRewrite = {
  input: ({ url }) => {
    const { subject } = parseHost(url.host)
    if (!subject || subjectOfPath(url.pathname) === subject) return undefined
    url.pathname = url.pathname === '/' ? `/${subject}` : `/${subject}${url.pathname}`
    return url
  },
  output: ({ url }) => {
    const { base } = parseHost(url.host)
    if (!base) return undefined
    const target = subjectOfPath(url.pathname)
    const host = target ? `${target}.${base}` : base
    if (target) url.pathname = stripSubject(url.pathname, target)
    if (url.host !== host) url.host = host
    return url
  },
}

/** Adresse til et fag fra en gitt vert. Fag i appen følger verten (localhost i dev). */
export function subjectHref(code: string, host: string) {
  const s = getSubject(code)
  if (!s) return null
  if (s.kind === 'external') return subjectUrl(s)
  const { base } = parseHost(host)
  if (!base) return `/${s.code}`
  // Fag som ennå ikke har sitt eget subdomene, lenkes til der de ligger i dag. Lokalt brukes appen.
  if (base === ROOT_DOMAIN && s.url) return s.url
  return `${base.startsWith('localhost') ? 'http' : 'https'}://${s.code}.${base}/`
}
