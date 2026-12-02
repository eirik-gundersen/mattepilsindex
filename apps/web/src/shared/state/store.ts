// Lokalt lager for et fag. All tilstand i et fag går gjennom her. Bygget ut fra ttk4115 sitt lager.
//
//  - Nøkkel/verdi oppå localStorage med fagets prefiks («ttk4115:problems»). Tåler privat modus og SSR.
//  - Hver nøkkel har et tidsstempel for siste endring i «__t». Sletting lagrer tidsstempelet uten verdi.
//    Det er alt en senere sync trenger: send nøkler endret etter forrige sync, og siste endring vinner per nøkkel.
//  - Rader (rows) er nøkler på formen «<samling>/<id>», én per rad, så to enheter som endrer
//    hver sin rad ikke overskriver hverandre.
//  - Nøkler som starter med «ui:» er visningsvalg og skal ikke synkes.
//  - Endringer synkes mellom faner via 'storage'-eventet.
//  - Online lagring (src/shared/sync) leser `snapshot()`, slår inn data fra serveren med `merge()` og lytter med `onChange()`.
import { useCallback, useSyncExternalStore } from 'react'
import { receiveHandoff } from '../handoff'
import { isSyncedKey } from '../sync/api'

export type Row<T> = T & { id: string; updatedAt: number }

const TIMES = '__t'

export function createStore(code: string) {
  const prefix = `${code}:`
  // Fremgang fra en gammel adresse (#flytt=…) må inn før noe leses eller skrives.
  receiveHandoff(prefix)

  const listeners = new Set<() => void>()
  const changeListeners = new Set<() => void>()
  const cache = new Map<string, unknown>()
  const lists = new Map<string, Row<unknown>[]>()

  function ls(): Storage | null {
    try {
      return typeof window === 'undefined' ? null : window.localStorage
    } catch {
      return null
    }
  }

  function readRaw<T>(key: string, fallback: T): T {
    try {
      const raw = ls()?.getItem(prefix + key)
      if (raw != null) return JSON.parse(raw) as T
    } catch {}
    return fallback
  }

  function writeRaw(key: string, value: unknown) {
    try {
      if (value === undefined) ls()?.removeItem(prefix + key)
      else ls()?.setItem(prefix + key, JSON.stringify(value))
    } catch {}
  }

  function get<T>(key: string, fallback: T): T {
    if (cache.has(key)) return cache.get(key) as T
    const v = readRaw(key, fallback)
    cache.set(key, v)
    return v
  }

  function touch(keys: string[], at = Date.now()) {
    const times = { ...readRaw<Record<string, number>>(TIMES, {}) }
    for (const k of keys) times[k] = at
    writeRaw(TIMES, times)
  }

  function notify() {
    lists.clear()
    listeners.forEach((l) => l())
    changeListeners.forEach((l) => l())
  }

  /** Lagrer en verdi. `undefined` sletter nøkkelen. */
  function set<T>(key: string, value: T) {
    cache.set(key, value)
    writeRaw(key, value)
    touch([key])
    notify()
  }

  function update<T>(key: string, fallback: T, fn: (prev: T) => T) {
    set(key, fn(get(key, fallback)))
  }

  /** Glem hurtigbufferen (etter import/nullstilling eller endringer fra en annen fane). */
  function invalidate() {
    cache.clear()
    notify()
  }

  /** Alle nøkler for faget, uten prefiks og uten interne nøkler. */
  function keys(): string[] {
    const s = ls()
    if (!s) return [...cache.keys()]
    const out: string[] = []
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i)
      if (k?.startsWith(prefix) && k !== prefix + TIMES) out.push(k.slice(prefix.length))
    }
    return out
  }

  /** Tidsstempel for siste endring per nøkkel, også slettede. */
  function times(): Record<string, number> {
    return readRaw<Record<string, number>>(TIMES, {})
  }

  function available() {
    try {
      const s = ls()
      if (!s) return false
      s.setItem(prefix + '__test', '1')
      s.removeItem(prefix + '__test')
      return true
    } catch {
      return false
    }
  }

  /** Alle verdier, til eksport. */
  function dump() {
    const data: Record<string, unknown> = {}
    for (const k of keys()) data[k] = get(k, null)
    return data
  }

  /** Sletter alt og legger inn `data`. Tidsstemplene settes til nå, så importen vinner ved sync. */
  function replaceAll(data: Record<string, unknown>) {
    const old = keys()
    for (const k of old) writeRaw(k, undefined)
    for (const [k, v] of Object.entries(data)) writeRaw(k, v)
    touch([...old, ...Object.keys(data)])
    invalidate()
  }

  function sizeBytes() {
    let n = 0
    for (const k of [...keys(), TIMES]) {
      try {
        n += (ls()?.getItem(prefix + k)?.length ?? 0) + k.length
      } catch {}
    }
    return n * 2
  }

  // ── Online lagring ──
  /** Alt som skal sikkerhetskopieres: verdiene og tidsstemplene (også for slettede nøkler), uten ui:- og sync:-nøkler. */
  function snapshot() {
    const data: Record<string, unknown> = {}
    for (const k of keys()) if (isSyncedKey(k)) data[k] = readRaw(k, null)
    const t: Record<string, number> = {}
    for (const [k, at] of Object.entries(times())) if (isSyncedKey(k)) t[k] = at
    return { data, times: t }
  }

  /**
   * Slår inn data fra serveren: per nøkkel vinner det nyeste tidsstempelet. Er det nyeste en sletting, slettes nøkkelen.
   * Gir hvor mange nøkler som ble endret her.
   */
  function merge(remote: { data: Record<string, unknown>; times: Record<string, number> }) {
    const local = { ...times() }
    let changed = 0
    for (const [k, at] of Object.entries(remote.times)) {
      if (!isSyncedKey(k) || typeof at !== 'number' || at <= (local[k] ?? 0)) continue
      writeRaw(k, k in remote.data ? remote.data[k] : undefined)
      local[k] = at
      changed++
    }
    // Verdier uten tidsstempel på serveren (eldre data) tas bare inn hvis de mangler her.
    for (const [k, v] of Object.entries(remote.data)) {
      if (!isSyncedKey(k) || k in remote.times || local[k] !== undefined || readRaw(k, undefined) !== undefined) continue
      writeRaw(k, v)
      changed++
    }
    if (changed) {
      writeRaw(TIMES, local)
      invalidate()
    }
    return changed
  }

  /** Kalles etter hver endring i denne fanen. Gir en funksjon som slutter å lytte. */
  function onChange(fn: () => void) {
    changeListeners.add(fn)
    return () => changeListeners.delete(fn)
  }

  // ── Rader ──
  function rowKey(collection: string, id: string) {
    if (collection.includes('/') || id.includes('/')) throw new Error(`Ugyldig rad: ${collection}/${id}`)
    return `${collection}/${id}`
  }

  function rows<T>(collection: string): Row<T>[] {
    let list = lists.get(collection) as Row<T>[] | undefined
    if (!list) {
      const p = `${collection}/`
      list = keys()
        .filter((k) => k.startsWith(p))
        .map((k) => get<Row<T> | undefined>(k, undefined))
        .filter((r): r is Row<T> => r !== undefined)
        .sort((a, b) => a.updatedAt - b.updatedAt)
      lists.set(collection, list as Row<unknown>[])
    }
    return list
  }

  function row<T>(collection: string, id: string): Row<T> | undefined {
    return get<Row<T> | undefined>(rowKey(collection, id), undefined)
  }

  /** Oppretter eller oppdaterer en rad. Feltene i `patch` flettes inn i det som finnes. */
  function put<T>(collection: string, id: string, patch: Partial<T>) {
    const key = rowKey(collection, id)
    const prev = get<Row<T> | undefined>(key, undefined)
    set(key, { ...prev, ...patch, id, updatedAt: Date.now() })
  }

  function remove(collection: string, id: string) {
    set(rowKey(collection, id), undefined)
  }

  /** Legger til en hendelse. Hendelser endres aldri, så de kan slås sammen fra flere enheter. */
  function log<T extends object>(type: string, data?: T) {
    const id = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
    set(rowKey('events', id), { ...data, type, id, updatedAt: Date.now() })
  }

  // ── React ──
  function subscribe(l: () => void) {
    listeners.add(l)
    const onStorage = (e: StorageEvent) => {
      if (e.key == null || e.key.startsWith(prefix)) {
        if (e.key) cache.delete(e.key.slice(prefix.length))
        else cache.clear()
        lists.clear()
        l()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => {
      listeners.delete(l)
      window.removeEventListener('storage', onStorage)
    }
  }

  function useStored<T>(key: string, fallback: T) {
    const value = useSyncExternalStore(
      subscribe,
      () => get(key, fallback),
      () => fallback,
    )
    const setValue = useCallback(
      (v: T | ((prev: T) => T)) => {
        const prev = get(key, fallback)
        set(key, typeof v === 'function' ? (v as (p: T) => T)(prev) : v)
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [key],
    )
    return [value, setValue] as const
  }

  /** Et sett med id-er (lagret som liste). */
  function useSet(key: string) {
    const [list, setList] = useStored<string[]>(key, EMPTY)
    const has = useCallback((id: string) => list.includes(id), [list])
    const toggle = useCallback(
      (id: string, on?: boolean) =>
        setList((prev) => {
          const isOn = prev.includes(id)
          const want = on ?? !isOn
          if (want === isOn) return prev
          return want ? [...prev, id] : prev.filter((x) => x !== id)
        }),
      [setList],
    )
    return { list, has, toggle }
  }

  function useRows<T>(collection: string): Row<T>[] {
    return useSyncExternalStore(
      subscribe,
      () => rows<T>(collection),
      () => EMPTY as Row<T>[],
    )
  }

  function useRow<T>(collection: string, id: string): Row<T> | undefined {
    return useSyncExternalStore(
      subscribe,
      () => row<T>(collection, id),
      () => undefined,
    )
  }

  return {
    code,
    prefix,
    get,
    set,
    update,
    invalidate,
    keys,
    times,
    available,
    dump,
    replaceAll,
    sizeBytes,
    snapshot,
    merge,
    onChange,
    rows,
    row,
    put,
    remove,
    log,
    useStored,
    useSet,
    useRows,
    useRow,
  }
}

export type Store = ReturnType<typeof createStore>

const EMPTY: never[] = []

/** true etter hydrering – for å unngå at lagret tilstand blinker feil ved første render. */
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  )
}
