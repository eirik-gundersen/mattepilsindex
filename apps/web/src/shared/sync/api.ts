// Online lagring: kontrakten mellom nettleseren (client.ts, UI) og serveren (src/konto/). Ren kode, ingen Cloudflare-API-er.
// Se docs/sync.md for hele designet.

/** Tilgangskoden: 16 tegn Crockford base32 (80 bit), vist som XXXX-XXXX-XXXX-XXXX. */
export const CODE_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
export const CODE_LENGTH = 16

/** Normaliserer det brukeren skriver: store bokstaver, uten bindestreker og mellomrom, O→0, I/L→1. Null hvis ugyldig. */
export function normalizeCode(input: string): string | null {
  const c = input
    .toUpperCase()
    .replace(/[\s-]/g, '')
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
  if (c.length !== CODE_LENGTH) return null
  for (const ch of c) if (!CODE_ALPHABET.includes(ch)) return null
  return c
}

export const formatCode = (code: string) => code.match(/.{1,4}/g)?.join('-') ?? code

export const EMAIL_PATTERN = /^[^\s@]{1,64}@[^\s@]{1,190}\.[a-z]{2,}$/i
export const MAX_EMAIL = 254

/** Fag som kan synkes (samme koder som src/subjects.ts). */
export const SUBJECT_PATTERN = /^[a-z]{2,4}\d{4}$/
/** Fil-id-er fra src/shared/state/files.ts. */
export const FILE_ID_PATTERN = /^[a-z0-9-]{4,64}$/i

/** Største snapshot av ett fag (JSON), og største fil. localStorage har plass til rundt 5 MB. */
export const MAX_SNAPSHOT_BYTES = 6 * 1024 * 1024
export const MAX_FILE_BYTES = 5 * 1024 * 1024
/** Samlet lagring per konto (snapshots + filer). */
export const MAX_ACCOUNT_BYTES = 200 * 1024 * 1024

/** Nøkler som aldri sendes: visningsvalg og sync sin egen tilstand. */
export const isSyncedKey = (key: string) => !key.startsWith('ui:') && !key.startsWith('sync:')

/** Ett fag slik det lagres i R2. `times` har også slettede nøkler (uten verdi i `data`). */
export type Snapshot = {
  v: 1
  subject: string
  data: Record<string, unknown>
  times: Record<string, number>
  /** Settes av serveren når snapshoten lagres (ms). */
  savedAt: number
}

/** Det klienten sender: snapshot uten savedAt. */
export type SnapshotInput = Omit<Snapshot, 'savedAt'>

export type AccountInfo = {
  /** E-posten med det meste skjult: k••••@icloud.com */
  email: string
  createdAt: number
  /** Siste lagrede snapshot per fag (ms). */
  subjects: Record<string, number>
}

/** Feilkoder fra serveren. Svarene er alltid JSON: enten data eller { error }. */
export type ApiError =
  | 'invalid' // ugyldig e-post, kode eller data
  | 'origin' // kallet kom ikke fra våre sider
  | 'limit' // for mange forsøk, vent litt
  | 'mail-quota' // månedens e-postkvote er brukt opp
  | 'mail-failed' // e-posten kunne ikke sendes
  | 'unknown-code' // ingen konto med denne koden
  | 'signed-out' // ingen gyldig konto-cookie
  | 'too-big' // snapshot, fil eller konto er for stor
  | 'not-found'
  | 'error'

/**
 * Endepunktene. Alle ligger under /api/konto på alle verter, svarer JSON og krever Origin fra våre sider.
 * Kontoen følger med som cookien COOKIE (HttpOnly) på .mattepils.no, så den gjelder i alle fag.
 *
 *   POST   /api/konto/start        { email }      → { info }       ny konto, kode på e-post, cookie settes
 *   POST   /api/konto/aktiver      { code }       → { info }       cookie settes
 *   POST   /api/konto/glemt        { email }      → { ok: true }   nye koder på e-post til alle kontoer med e-posten
 *   GET    /api/konto                             → { info }       eller 401 signed-out
 *   POST   /api/konto/logg-ut                     → { ok: true }   sletter cookien på denne enheten
 *   DELETE /api/konto                             → { ok: true }   sletter konto, snapshots og filer
 *   GET    /api/konto/fag/<fag>                   → Snapshot       eller 404 not-found
 *   PUT    /api/konto/fag/<fag>    SnapshotInput  → { savedAt }
 *   GET    /api/konto/filer/<fag>                 → { ids }        fil-id-er som er lastet opp
 *   PUT    /api/konto/fil/<fag>/<id>  (bytes, content-type)  → { ok: true }
 *   GET    /api/konto/fil/<fag>/<id>              → bytes          eller 404
 */
export const API = '/api/konto'
export const COOKIE = 'mp_konto'

export type InfoResponse = { info: AccountInfo }
export type OkResponse = { ok: true }
export type SavedResponse = { savedAt: number }
export type IdsResponse = { ids: string[] }
export type ErrorResponse = { error: ApiError }
