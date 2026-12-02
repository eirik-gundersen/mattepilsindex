// En falsk Sync for å prøve SyncButton og RestoreButton uten server. Ren kode, ingen nettverk.
// Prøv: const sync = createMockSync({ status: 'off' }); <SyncButton sync={sync} />. Kontrollene på `mock` lar deg
// tvinge frem statusene ('loading', 'off', 'on', 'saving', 'error') og feil.
import { useSyncExternalStore } from 'react'
import type { Sync, SyncResult, SyncState } from './types'

export type MockOptions = {
  /** Startstatus. Standard 'loading', som går over til `after` etter `loadMs`. */
  status?: SyncState['status']
  /** Status etter lasting når `status` er 'loading'. Standard 'off'. */
  after?: 'off' | 'on'
  loadMs?: number
  /** Forsinkelse på hvert kall (ms). Standard 600. */
  delayMs?: number
}

export type MockSync = Sync & {
  mock: {
    get(): SyncState
    set(patch: Partial<SyncState>): void
    /** Neste kall feiler med denne meldingen. */
    failNext(message: string): void
  }
}

/** Gyldig kode i mocken. Alle andre koder gir «Feil kode». */
export const MOCK_CODE = 'ABCD-EFGH-JKMN-PQRS'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const hide = (email: string) => email.replace(/^(.)[^@]*/, '$1••••')

export function createMockSync(opts: MockOptions = {}): MockSync {
  const delay = opts.delayMs ?? 600
  let state: SyncState = { status: opts.status ?? 'loading' }
  if (state.status !== 'loading' && state.status !== 'off') state = { ...state, email: 'k••••@example.com', savedAt: Date.now() - 90_000 }
  let fail: string | null = null
  const listeners = new Set<() => void>()

  const set = (patch: Partial<SyncState>) => {
    state = { ...state, ...patch }
    for (const l of listeners) l()
  }

  if (state.status === 'loading') {
    setTimeout(() => {
      if (opts.after === 'on') set({ status: 'on', email: 'k••••@example.com', savedAt: Date.now() - 90_000 })
      else set({ status: 'off' })
    }, opts.loadMs ?? 800)
  }

  async function call(fn: () => SyncResult | void): Promise<SyncResult> {
    await wait(delay)
    if (fail) {
      const message = fail
      fail = null
      return { ok: false, message }
    }
    return fn() ?? { ok: true }
  }

  const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(e)
  const bad = (message: string): SyncResult => ({ ok: false, message })

  return {
    useSyncState: () =>
      useSyncExternalStore(
        (cb) => {
          listeners.add(cb)
          return () => listeners.delete(cb)
        },
        () => state,
        () => ({ status: 'loading' }) as SyncState,
      ),
    enable: (email) =>
      call(() => {
        if (!validEmail(email)) return bad('Skriv en gyldig e-post.')
        set({ status: 'on', email: hide(email), savedAt: Date.now(), error: undefined })
      }),
    activate: (code) =>
      call(() => {
        if (code.toUpperCase().replace(/[\s-]/g, '') !== MOCK_CODE.replace(/-/g, '')) return bad('Feil kode.')
        set({ status: 'on', email: 'k••••@example.com', savedAt: Date.now(), error: undefined })
      }),
    forgot: (email) => call(() => (validEmail(email) ? undefined : bad('Skriv en gyldig e-post.'))),
    async saveNow() {
      if (state.status === 'off' || state.status === 'loading') return bad('Online lagring er av.')
      set({ status: 'saving' })
      const res = await call(() => undefined)
      set(res.ok ? { status: 'on', savedAt: Date.now(), error: undefined } : { status: 'error', error: res.message })
      return res
    },
    signOut: () => call(() => set({ status: 'off', email: undefined, savedAt: undefined, error: undefined })),
    deleteAccount: () => call(() => set({ status: 'off', email: undefined, savedAt: undefined, error: undefined })),
    mock: {
      get: () => state,
      set,
      failNext: (message) => {
        fail = message
      },
    },
  }
}
