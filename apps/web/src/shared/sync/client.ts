// Online lagring i nettleseren: én instans per fag, laget i fagets lib/store.ts med createSync(store, files).
// Appen jobber som før mot lageret. Her sendes et snapshot av faget til serveren litt etter hver endring, og når
// fanen skjules. Ved sidelasting og aktivering hentes snapshoten og slås sammen med det lokale (nyeste per nøkkel).
// Bilder (IndexedDB) lastes opp når de mangler på serveren, og hentes når snapshoten peker på bilder som mangler her.
// Kontoen er en HttpOnly-cookie som serveren setter, så koden ligger aldri i JavaScript. Se docs/sync.md.
import { useSyncExternalStore } from 'react'
import type { FileStore } from '#/shared/state/files'
import type { Store } from '#/shared/state/store'
import { API, EMAIL_PATTERN, normalizeCode, type AccountInfo, type ApiError, type Snapshot, type SnapshotInput } from './api'
import type { Sync, SyncResult, SyncState } from './types'

/** Så lenge etter siste endring sendes snapshoten. */
const DEBOUNCE_MS = 20_000
/** Ny prøve etter en feil. */
const RETRY_MS = 60_000
/** fetch med keepalive tåler bare små kropper. Større snapshots sendes vanlig når fanen skjules. */
const KEEPALIVE_MAX = 60_000

const messages: Record<ApiError, string> = {
  invalid: 'Sjekk det du skrev inn.',
  origin: 'Kunne ikke nå serveren.',
  limit: 'For mange forsøk. Vent litt og prøv igjen.',
  'mail-quota': 'Vi har sendt for mange e-poster denne måneden. Prøv igjen neste måned.',
  'mail-failed': 'E-posten kunne ikke sendes. Sjekk adressen og prøv igjen.',
  'unknown-code': 'Fant ingen konto med den koden.',
  'signed-out': 'Online lagring er ikke på her lenger.',
  'too-big': 'Dataene er for store til å lagres online.',
  'not-found': 'Fant ikke dataene.',
  error: 'Noe gikk galt. Prøv igjen senere.',
}
const OFFLINE = 'Får ikke kontakt med serveren. Prøver igjen.'

type Res<T> = { ok: true; data: T; status: number } | { ok: false; error: ApiError | 'offline'; status: number }

async function call<T>(method: string, path: string, body?: BodyInit | object, init?: RequestInit): Promise<Res<T>> {
  try {
    const isJson = typeof body === 'object' && !(body instanceof Blob) && !(body instanceof FormData)
    const res = await fetch(API + path, {
      method,
      credentials: 'same-origin',
      headers: isJson ? { 'content-type': 'application/json' } : body instanceof Blob ? { 'content-type': body.type || 'application/octet-stream' } : undefined,
      body: isJson ? JSON.stringify(body) : (body as BodyInit | undefined),
      ...init,
    })
    if (res.ok) {
      const type = res.headers.get('content-type') ?? ''
      return { ok: true, status: res.status, data: (type.includes('json') ? await res.json() : await res.blob()) as T }
    }
    const err = (await res.json().catch(() => null)) as { error?: ApiError } | null
    return { ok: false, status: res.status, error: err?.error ?? 'error' }
  } catch {
    return { ok: false, status: 0, error: 'offline' }
  }
}

const fail = (error: ApiError | 'offline'): SyncResult => ({ ok: false, message: error === 'offline' ? OFFLINE : messages[error] })

/** «fil:<id>» i dataene: bildene snapshoten peker på. */
export function fileIdsIn(data: unknown): string[] {
  const ids = new Set<string>()
  for (const m of JSON.stringify(data).matchAll(/fil:([a-z0-9-]{4,64})/gi)) ids.add(m[1])
  return [...ids]
}

/** Har det lokale noe serveren ikke har (nyere tidsstempel, eller nøkler serveren ikke kjenner)? */
export function hasLocalChanges(local: { times: Record<string, number> }, remote: { times: Record<string, number> }) {
  return Object.entries(local.times).some(([k, at]) => at > (remote.times[k] ?? 0))
}

export function createSync(store: Store, files?: FileStore): Sync {
  let state: SyncState = { status: 'loading' }
  const listeners = new Set<() => void>()
  let started = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let pushing: Promise<void> | null = null
  /** Det sist lagrede snapshotet som tekst, så vi ikke sender det samme to ganger. */
  let lastSent = ''
  /** Fil-id-er som finnes på serveren. Hentes én gang per økt. */
  let remoteFiles: Set<string> | null = null

  const setState = (next: Partial<SyncState>) => {
    state = { ...state, ...next }
    listeners.forEach((l) => l())
  }
  const active = () => state.status === 'on' || state.status === 'saving' || state.status === 'error'

  function signedIn(info: AccountInfo) {
    setState({ status: 'on', email: info.email, savedAt: info.subjects[store.code], error: undefined })
  }
  function signedOutHere() {
    clearTimeout(timer)
    lastSent = ''
    remoteFiles = null
    setState({ status: 'off', email: undefined, savedAt: undefined, error: undefined })
  }

  function schedule(ms = DEBOUNCE_MS) {
    if (!active()) return
    clearTimeout(timer)
    timer = setTimeout(() => void push(), ms)
  }

  /** Henter snapshoten og slår den sammen med det lokale. Sender etterpå hvis det lokale har noe nytt. */
  async function pull(): Promise<SyncResult> {
    const r = await call<Snapshot>('GET', `/fag/${store.code}`)
    if (!r.ok && r.error === 'not-found') {
      schedule(0)
      return { ok: true }
    }
    if (!r.ok) {
      if (r.error === 'signed-out') signedOutHere()
      return fail(r.error)
    }
    const remote = r.data
    store.merge(remote)
    if (files) await downloadFiles(remote.data)
    if (hasLocalChanges(store.snapshot(), remote)) schedule(0)
    else {
      lastSent = JSON.stringify(snapshotInput())
      setState({ savedAt: remote.savedAt })
    }
    return { ok: true }
  }

  function snapshotInput(): SnapshotInput {
    return { v: 1, subject: store.code, ...store.snapshot() }
  }

  async function downloadFiles(data: unknown) {
    if (!files) return
    const local = new Set(await files.ids())
    for (const id of fileIdsIn(data)) {
      if (local.has(id)) continue
      const r = await call<Blob>('GET', `/fil/${store.code}/${id}`)
      if (r.ok) await files.put(id, r.data)
    }
  }

  async function uploadFiles(data: unknown) {
    if (!files) return
    if (!remoteFiles) {
      const r = await call<{ ids: string[] }>('GET', `/filer/${store.code}`)
      if (!r.ok) return
      remoteFiles = new Set(r.data.ids)
    }
    for (const id of fileIdsIn(data)) {
      if (remoteFiles.has(id)) continue
      const blob = await files.blob(id)
      if (!blob) continue
      const r = await call<{ ok: true }>('PUT', `/fil/${store.code}/${id}`, blob)
      if (r.ok) remoteFiles.add(id)
      else if (r.error === 'too-big') continue
      else return
    }
  }

  /** Sender snapshoten hvis den er endret, og bilder som mangler. `keepalive` når fanen skjules. */
  function push(keepalive = false): Promise<void> {
    if (pushing) return pushing.then(() => (active() ? push(keepalive) : undefined))
    pushing = (async () => {
      clearTimeout(timer)
      if (!active()) return
      const input = snapshotInput()
      const body = JSON.stringify(input)
      if (body === lastSent) {
        if (state.status !== 'on') setState({ status: 'on', error: undefined })
        return
      }
      setState({ status: 'saving' })
      const useKeepalive = keepalive && body.length < KEEPALIVE_MAX
      const r = await call<{ savedAt: number }>('PUT', `/fag/${store.code}`, body, {
        keepalive: useKeepalive,
        headers: { 'content-type': 'application/json' },
      })
      if (r.ok) {
        lastSent = body
        setState({ status: 'on', savedAt: r.data.savedAt, error: undefined })
        if (!keepalive) await uploadFiles(input.data)
        return
      }
      if (r.error === 'signed-out') return signedOutHere()
      if (r.error === 'limit') {
        setState({ status: 'saving' })
        return schedule(12_000)
      }
      setState({ status: 'error', error: r.error === 'offline' ? OFFLINE : messages[r.error] })
      schedule(RETRY_MS)
    })().finally(() => {
      pushing = null
    })
    return pushing
  }

  function start() {
    if (started || typeof window === 'undefined') return
    started = true
    store.onChange(() => schedule())
    const flush = () => {
      if (active() && timer !== undefined) void push(true)
    }
    document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush())
    window.addEventListener('pagehide', flush)
    window.addEventListener('online', () => state.status === 'error' && schedule(0))
    void (async () => {
      const r = await call<{ info: AccountInfo }>('GET', '')
      if (!r.ok) return setState({ status: 'off' })
      signedIn(r.data.info)
      await pull()
    })()
  }

  function useSyncState() {
    return useSyncExternalStore(
      (l) => {
        listeners.add(l)
        start()
        return () => listeners.delete(l)
      },
      () => state,
      () => state,
    )
  }

  async function enable(email: string): Promise<SyncResult> {
    const e = email.trim()
    if (!EMAIL_PATTERN.test(e)) return { ok: false, message: 'Skriv en gyldig e-postadresse.' }
    const r = await call<{ info: AccountInfo }>('POST', '/start', { email: e })
    if (!r.ok) return fail(r.error)
    signedIn(r.data.info)
    lastSent = ''
    remoteFiles = new Set()
    await push()
    return state.status === 'error' ? { ok: false, message: state.error ?? messages.error } : { ok: true }
  }

  async function activate(input: string): Promise<SyncResult> {
    const code = normalizeCode(input)
    if (!code) return { ok: false, message: 'Koden har 16 tegn, som XXXX-XXXX-XXXX-XXXX.' }
    const r = await call<{ info: AccountInfo }>('POST', '/aktiver', { code })
    if (!r.ok) return fail(r.error)
    signedIn(r.data.info)
    lastSent = ''
    remoteFiles = null
    return pull()
  }

  async function forgot(email: string): Promise<SyncResult> {
    const e = email.trim()
    if (!EMAIL_PATTERN.test(e)) return { ok: false, message: 'Skriv en gyldig e-postadresse.' }
    const r = await call<{ ok: true }>('POST', '/glemt', { email: e })
    return r.ok ? { ok: true } : fail(r.error)
  }

  async function saveNow(): Promise<SyncResult> {
    if (!active()) return fail('signed-out')
    await push()
    return state.status === 'error' ? { ok: false, message: state.error ?? messages.error } : { ok: true }
  }

  async function signOut(): Promise<SyncResult> {
    if (timer !== undefined) await push()
    const r = await call<{ ok: true }>('POST', '/logg-ut')
    if (!r.ok && r.error !== 'signed-out') return fail(r.error)
    signedOutHere()
    return { ok: true }
  }

  async function deleteAccount(): Promise<SyncResult> {
    const r = await call<{ ok: true }>('DELETE', '')
    if (!r.ok && r.error !== 'signed-out') return fail(r.error)
    signedOutHere()
    return { ok: true }
  }

  return { useSyncState, enable, activate, forgot, saveNow, signOut, deleteAccount }
}
