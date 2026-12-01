import { useCallback, useEffect, useRef } from 'react'
import type { PlaybackSample } from './panopto'
import { canAutoMark, store, type VideoState } from './store'
import { VideoWatch } from './videoWatch'

/** Ett begrenset sammendrag per video, skrevet maks hvert tiende sekund + ved avreise. */
export function useVideoWatch(id: string) {
  const tracker = useRef<VideoWatch | null>(null)
  const lastSave = useRef(0)
  const flush = useCallback(() => {
    const watch = tracker.current
    if (!watch?.dirty) return
    const row = store.row<VideoState>('videos', id)
    const auto = !row?.seen && canAutoMark(row) && watch.complete()
    store.put<VideoState>('videos', id, { watch: watch.snapshot(), ...(auto ? { seen: true, seenBy: 'auto' as const } : {}) })
    watch.dirty = false
    lastSave.current = performance.now()
  }, [id])

  useEffect(() => {
    tracker.current = new VideoWatch(store.row<VideoState>('videos', id)?.watch)
    lastSave.current = performance.now()
    const hide = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hide)
    return () => {
      flush()
      tracker.current = null
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [id, flush])

  const record = useCallback((sample: PlaybackSample) => {
    const watch = tracker.current
    if (!watch) return
    watch.record(sample, performance.now())
    const row = store.row<VideoState>('videos', id)
    if (performance.now() - lastSave.current >= 10_000 || (!row?.seen && canAutoMark(row) && watch.complete())) flush()
  }, [id, flush])
  const reset = useCallback(() => tracker.current?.reset(), [])
  return { record, reset }
}
