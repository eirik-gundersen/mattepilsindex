// Begrenset, lokal dekning av en Panopto-video. Ingen rå hendelseslogg eller persondata.
// Videoen merkes som sett når avspilte deler dekker det meste av den (se complete()).
import type { PlaybackSample } from './panopto'

export const BINS = 200
export type WatchProgress = { version: 1; duration: number; bins: number[] }

/** Vektet sikkerhet, ikke en kalibrert statistisk sannsynlighet eller et tilfeldig trekk. */
export function watchConfidence(progress: WatchProgress): number {
  const bins = new Set(progress.bins.filter((n) => Number.isInteger(n) && n >= 0 && n < BINS))
  const coverage = bins.size / BINS
  const ending = [...bins].filter((n) => n >= BINS * 0.9).length / (BINS * 0.1)
  return 1 / (1 + Math.exp(-(-8 + 12 * coverage + 0.8 * ending)))
}

export class VideoWatch {
  private bins = new Set<number>()
  private duration = 0
  private previous?: PlaybackSample & { clock: number }
  dirty = false

  constructor(saved?: WatchProgress) {
    if (saved?.version === 1 && Number.isFinite(saved.duration) && saved.duration > 0 && Array.isArray(saved.bins)) {
      this.duration = saved.duration
      this.bins = new Set(saved.bins.filter((n) => Number.isInteger(n) && n >= 0 && n < BINS))
    }
  }

  /** Meldinger etter søking/ny iframe må etablere et nytt utgangspunkt. */
  reset() { this.previous = undefined }

  record(sample: PlaybackSample, clock: number) {
    if (Math.abs(sample.duration - this.duration) > Math.max(1, this.duration * 0.01)) {
      this.bins.clear()
      this.previous = undefined
      this.dirty = true
    }
    this.duration = sample.duration
    const prev = this.previous
    this.previous = { ...sample, clock }
    if (!prev || prev.paused || prev.finished) return
    const elapsed = (clock - prev.clock) / 1000
    const moved = sample.time - prev.time
    // Hopp, tilbakespoling, pauser og lange meldingsopphold teller ikke som avspilling.
    if (elapsed <= 0 || elapsed > 15 || moved <= 0 || moved > elapsed * Math.max(prev.speed, sample.speed) + 0.75) return
    const first = Math.floor(prev.time / this.duration * BINS)
    const last = Math.min(BINS - 1, Math.ceil(sample.time / this.duration * BINS) - 1)
    for (let i = Math.max(0, first); i <= last; i++) {
      if (!this.bins.has(i)) { this.bins.add(i); this.dirty = true }
    }
  }

  snapshot(): WatchProgress { return { version: 1, duration: this.duration, bins: [...this.bins].sort((a, b) => a - b) } }
  complete() { return this.bins.size >= BINS * 0.8 && watchConfidence(this.snapshot()) >= 0.95 }
}

/** Det et fag lagrer per video for at «sett» skal virke (samlingen 'videos'). */
export type SeenState = {
  seen?: boolean
  /** Mangler på gamle avkrysninger, som regnes som manuelle. */
  seenBy?: 'manual' | 'auto'
  /** Når videoen sist ble åpnet (ms). */
  openedAt?: number
  watch?: WatchProgress
}

/** Eksisterende avkrysninger før automatikk ble innført regnes også som manuelle valg. */
export function canAutoMark(row: SeenState | undefined) {
  return row?.seen === undefined || row.seenBy === 'auto'
}
