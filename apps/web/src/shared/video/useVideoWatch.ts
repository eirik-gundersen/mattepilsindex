// Følger med på hvor mye av en Panopto-video som er spilt av, og merker den som sett når nesten alt er sett (watch.ts).
// Skriver ett begrenset sammendrag per video til samlingen 'videos', maks hvert tiende sekund og når man forlater siden.
import { useCallback, useEffect, useRef } from 'react'
import type { Store } from '#/shared/state/store'
import type { PlaybackSample } from './panopto'
import { VideoWatch, canAutoMark, type SeenState, type WatchProgress } from './watch'

export type WatchEvents = {
  /** Første avspilling per besøk på videosiden. */
  onStarted?: () => void
  /** Videoen ble merket som sett automatisk. */
  onAutoSeen?: (watch: WatchProgress) => void
}

export function useVideoWatch(store: Store, id: string, events: WatchEvents = {}) {
  const tracker = useRef<VideoWatch | null>(null)
  const lastSave = useRef(0)
  const started = useRef(false)
  const on = useRef(events)
  on.current = events
  const flush = useCallback(() => {
    const watch = tracker.current
    if (!watch?.dirty) return
    const row = store.row<SeenState>('videos', id)
    const auto = !row?.seen && canAutoMark(row) && watch.complete()
    const snapshot = watch.snapshot()
    store.put<SeenState>('videos', id, { watch: snapshot, ...(auto ? { seen: true, seenBy: 'auto' as const } : {}) })
    if (auto) on.current.onAutoSeen?.(snapshot)
    watch.dirty = false
    lastSave.current = performance.now()
  }, [store, id])

  useEffect(() => {
    tracker.current = new VideoWatch(store.row<SeenState>('videos', id)?.watch)
    lastSave.current = performance.now()
    started.current = false
    const hide = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hide)
    return () => {
      flush()
      tracker.current = null
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [store, id, flush])

  const record = useCallback((sample: PlaybackSample) => {
    const watch = tracker.current
    if (!watch) return
    if (!started.current && !sample.paused && !sample.finished) {
      started.current = true
      on.current.onStarted?.()
    }
    watch.record(sample, performance.now())
    const row = store.row<SeenState>('videos', id)
    if (performance.now() - lastSave.current >= 10_000 || (!row?.seen && canAutoMark(row) && watch.complete())) flush()
  }, [store, id, flush])
  const reset = useCallback(() => tracker.current?.reset(), [])
  return { record, reset }
}
