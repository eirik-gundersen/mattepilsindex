// Regnestykket bak FilterMap: temaene er spektrallinjer gjennom et Butterworth-lavpass.
// Rekkefølgen på frekvensaksen er Kan, Usikker, Kan ikke, Gjenstår. Knekkfrekvensen ligger midt i «Usikker»,
// så båndbredden vokser med det man kan.
import type { Levels } from './levels'
import type { Level } from './store'

const rank = (l: Level | undefined) => (l === undefined ? 3 : 2 - l)

export type FilterState = {
  /** Plassen (0, 1, 2 …) på frekvensaksen per tema. */
  slot: Record<string, number>
  /** Knekkfrekvens, målt i plasser. */
  fc: number
  /** Filterorden (2n er eksponenten i amplitudekvadratet). */
  n: number
  known: number
}

/** |H(f)| for Butterworth-lavpass. */
export const gain = (f: number, fc: number, n: number) => 1 / Math.sqrt(1 + (Math.max(f, 0) / fc) ** (2 * n))

export function filterState(ids: string[], levels: Levels): FilterState {
  const order = [...ids].sort((a, b) => rank(levels[a]) - rank(levels[b]) || Number(a) - Number(b))
  const known = ids.filter((id) => levels[id] === 2).length
  const unsure = ids.filter((id) => levels[id] === 1).length
  // Kan alt: knekken ligger langt utenfor, så kurven er flat over hele aksen.
  const fc = known === ids.length ? ids.length * 1.6 : Math.max(0.12, known + unsure / 2)
  // Ordenen velges så det siste man kan slipper gjennom (|H|² ≥ 0,9), og holdes innenfor 2–12.
  const edge = known - 0.5
  const n = edge > 0 && edge < fc ? Math.log(1 / 9) / (2 * Math.log(edge / fc)) : 2
  return { slot: Object.fromEntries(order.map((id, i) => [id, i])), fc, n: Math.min(12, Math.max(2, Math.ceil(n))), known }
}
