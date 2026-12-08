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
  /** Adressen faget har i dag, hvis det ikke ligger på <code>.mattepils.no ennå. For fag i appen gjelder den bare i produksjon. */
  url?: string
  /** Faget er ute på subdomenet sitt, men vises ikke på forsiden. */
  hidden?: boolean
}

export const subjects = [
  // Skjult på forsiden til brukeren vil vise det. Ligger fortsatt på tdt4110.mattepils.no.
  { code: 'tdt4110', name: 'ITGK', kind: 'app', hidden: true },
  { code: 'tdt4160', name: 'Datamaskiner', kind: 'app' },
  { code: 'ttt4265', name: 'Elektronisk systemdesign II', kind: 'app' },
  // Peker til den gamle Worker-en på ttk.mattepils.no til ttk4115.mattepils.no er koblet til denne appen (docs/overgang.md).
  { code: 'ttk4115', name: 'Lineær systemteori', kind: 'app', url: 'https://ttk.mattepils.no' },
  { code: 'tfy4115', name: 'Fysikk', kind: 'external' },
  // Flyttes til tma4420.mattepils.no når Astro-appen er over på Cloudflare.
  { code: 'tma4420', name: 'Matte 3', kind: 'external', url: 'https://4420.vercel.app' },
  { code: 'tma4410', name: 'Matte 2', kind: 'external', url: 'https://tma4410.vercel.app' },
] as const satisfies readonly Subject[]

export const ROOT_DOMAIN = 'mattepils.no'

export const appSubjects: readonly string[] = subjects.filter((s) => s.kind === 'app').map((s) => s.code)

export function getSubject(code: string | undefined | null): Subject | undefined {
  return subjects.find((s) => s.code === code)
}

/** Offentlig adresse til et fag. */
export function subjectUrl(s: Subject) {
  return ('url' in s && s.url) || `https://${s.code}.${ROOT_DOMAIN}`
}
