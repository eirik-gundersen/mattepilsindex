// Det UI-et (SyncButton, RestoreButton) får fra sync-klienten (client.ts). Én instans per fag: createSync(store, files).

export type SyncStatus =
  /** Vet ikke ennå (før hydrering eller mens /api/konto svarer). */
  | 'loading'
  /** Ingen konto på denne enheten. */
  | 'off'
  /** Konto aktiv, alt er lagret. */
  | 'on'
  /** Konto aktiv, endringer venter eller sendes nå. */
  | 'saving'
  /** Konto aktiv, men siste lagring feilet (offline, kvote o.l.). Prøver igjen av seg selv. */
  | 'error'

export type SyncState = {
  status: SyncStatus
  /** Skjult e-post (k••••@icloud.com) når kontoen er aktiv. */
  email?: string
  /** Sist alt var lagret på serveren (ms). */
  savedAt?: number
  /** Kort feilmelding på norsk når status er 'error'. */
  error?: string
}

/** Resultatet av en handling: ok, eller en kort feilmelding på norsk som kan vises rett i UI-et. */
export type SyncResult = { ok: true } | { ok: false; message: string }

export type Sync = {
  /** React-hook med gjeldende tilstand. */
  useSyncState(): SyncState
  /** Skru på online lagring: lager konto, sender koden på e-post og laster opp alt. */
  enable(email: string): Promise<SyncResult>
  /** Aktiver konto fra tilgangskode: henter dataene og slår dem sammen med det som ligger her (nyeste endring vinner). */
  activate(code: string): Promise<SyncResult>
  /** Glemt koden: sender nye koder til e-posten. De gamle slutter å virke. */
  forgot(email: string): Promise<SyncResult>
  /** Lagre nå i stedet for å vente. */
  saveNow(): Promise<SyncResult>
  /** Skru av på denne enheten. Dataene blir liggende både her og på serveren. */
  signOut(): Promise<SyncResult>
  /** Slett kontoen og alt som er lagret på serveren. Dataene på denne enheten blir liggende. */
  deleteAccount(): Promise<SyncResult>
}
