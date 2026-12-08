// Hvilken video man så på sist. Å åpne videosiden teller, for spilleren (Panopto) sier ikke fra når den starter.
import { useEffect } from 'react'
import { useHydrated, type Store } from '#/shared/state/store'
import type { SeenState } from './watch'

type Opened = { id: string; openedAt?: number }

/** Videoen som sist ble åpnet, blant dem som fortsatt finnes. */
export function latest(rows: Opened[], exists: (id: string) => boolean): { id: string; at: number } | undefined {
  let best: { id: string; at: number } | undefined
  for (const r of rows) if (r.openedAt && exists(r.id) && (!best || r.openedAt > best.at)) best = { id: r.id, at: r.openedAt }
  return best
}

/** Første usette etter `id` i rekkefølgen, ellers undefined. */
export function nextUnseen<T extends { id: string }>(list: T[], id: string, seen: Set<string>): T | undefined {
  return list.slice(list.findIndex((v) => v.id === id) + 1).find((v) => !seen.has(v.id))
}

const DAY = 86_400_000
const midnight = (t: number) => new Date(t).setHours(0, 0, 0, 0)

/** «i dag 14:05», «i går 09:30» eller «28. nov.». */
export function whenText(at: number, now: number) {
  const days = Math.round((midnight(now) - midnight(at)) / DAY)
  const clock = new Date(at).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })
  if (days <= 0) return `i dag ${clock}`
  if (days === 1) return `i går ${clock}`
  return new Date(at).toLocaleDateString('nb-NO', { day: 'numeric', month: 'short' })
}

/** Husker at videoen er åpnet. */
export function useMarkOpened(store: Store, id: string) {
  const hydrated = useHydrated()
  useEffect(() => {
    if (hydrated) store.put<SeenState>('videos', id, { openedAt: Date.now() })
  }, [store, hydrated, id])
}
