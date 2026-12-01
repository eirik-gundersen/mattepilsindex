// Regnestykket bak FilterMap: temaene ligger på frekvensaksen (0–1) til et Butterworth-lavpass.
// Det man kan, ligger på platået, det usikre i knekken, og resten i sperrebåndet. Platået finnes også når
// det er tomt, og vokser med det man kan.
import type { Levels } from './levels'
import type { Level } from './store'

const rank = (l: Level | undefined) => (l === undefined ? 3 : 2 - l)

export type FilterState = {
  /** Plasseringen på frekvensaksen, 0–1, per tema. */
  pos: Record<string, number>
  /** Knekkfrekvens, 0–1 (større enn 1 når alt slipper gjennom). */
  fc: number
  /** Filterorden. */
  n: number
  known: number
}

/** |H(f)| for Butterworth-lavpass. */
export const gain = (f: number, fc: number, n: number) => 1 / Math.sqrt(1 + (Math.max(f, 0) / fc) ** (2 * n))

/** `count` punkter jevnt fordelt på [a, b], med luft i endene. */
const spread = (count: number, a: number, b: number) => Array.from({ length: count }, (_, i) => a + ((b - a) * (i + 0.5)) / count)

export function filterState(ids: string[], levels: Levels): FilterState {
  const order = [...ids].sort((a, b) => rank(levels[a]) - rank(levels[b]) || Number(a) - Number(b))
  const total = ids.length
  const known = ids.filter((id) => levels[id] === 2).length
  const unsure = ids.filter((id) => levels[id] === 1).length
  const rest = total - known - unsure

  const all = known === total
  // Platå, knekk og sperrebånd deler aksen. Knekken blir bredere når mye er usikkert.
  const pass = all ? 1 : 0.2 + 0.72 * (known / total)
  const knee = rest ? Math.min(0.12 + 0.012 * unsure, (1 - pass) * 0.55) : 1 - pass
  const xs = [...spread(known, 0.01, pass), ...spread(unsure, pass, pass + knee), ...spread(rest, pass + knee, 1)]

  const fc = all ? 1.7 : pass + knee / 2
  // Orden: enden av platået skal slippe gjennom, |H|² = 0,9.
  const n = all ? 8 : Math.min(14, Math.log(1 / 9) / (2 * Math.log(pass / fc)))
  return { pos: Object.fromEntries(order.map((id, i) => [id, xs[i]])), fc, n, known }
}
