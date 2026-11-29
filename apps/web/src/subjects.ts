// Fagregisteret: alle fag som vises på forsiden. Én kilde, brukes av forsiden, rutingen og sjekkene.
//
//  kind 'app'       faget bor i denne appen: src/routes/<code>/, src/subjects/<code>/, public/<code>/
//  kind 'external'  faget bor i et eget repo (sites/<code>) og lenkes bare til
//
// Rekkefølgen her er rekkefølgen på forsiden.

export type Subject = {
  /** Fagkoden med små bokstaver. Bestemmer subdomenet: <code>.mattepils.no */
  code: string
  /** Kort navn under fagkoden på knappen. */
  name: string
  kind: 'app' | 'external'
  /** Bare for eksterne fag som ikke ligger på <code>.mattepils.no ennå. */
  url?: string
}

export const subjects = [
  { code: 'ttk4115', name: 'Lineær systemteori', kind: 'app' },
  { code: 'tfy4115', name: 'Fysikk', kind: 'external' },
  // Flyttes til tma4420.mattepils.no når Astro-appen er over på Cloudflare.
  { code: 'tma4420', name: 'Matte, uke for uke', kind: 'external', url: 'https://4420.vercel.app' },
  { code: 'tma4410', name: 'Forelesningsnotater', kind: 'external' },
] as const satisfies readonly Subject[]

export type SubjectCode = (typeof subjects)[number]['code']

export const ROOT_DOMAIN = 'mattepils.no'

export const appSubjects: readonly string[] = subjects.filter((s) => s.kind === 'app').map((s) => s.code)

export function getSubject(code: string | undefined | null): Subject | undefined {
  return subjects.find((s) => s.code === code)
}

/** Offentlig adresse til et fag. */
export function subjectUrl(s: Subject) {
  return ('url' in s && s.url) || `https://${s.code}.${ROOT_DOMAIN}`
}
