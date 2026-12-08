// Hvilke deler av opptaket som er spilt av: en stripe der de sette bitene er fylt. Hullene viser hva du hoppet over.
import { BINS, type WatchProgress } from '#/shared/video/watch'

/** Sammenhengende biter [fra, til) av de 200 delene. */
function runs(bins: number[]) {
  const out: [number, number][] = []
  for (const b of [...bins].sort((x, y) => x - y)) {
    const last = out[out.length - 1]
    if (last && b === last[1]) last[1] = b + 1
    else out.push([b, b + 1])
  }
  return out
}

export function WatchStrip({ watch, seen }: { watch: WatchProgress | undefined; seen: boolean }) {
  const bins = watch?.bins ?? []
  const pct = Math.round((100 * bins.length) / BINS)
  return (
    <div className={`watch-strip${seen ? ' is-seen' : ''}`} role="img" aria-label={`${pct} % av opptaket er spilt av`}>
      <svg viewBox={`0 0 ${BINS} 1`} preserveAspectRatio="none" aria-hidden="true">
        {runs(bins).map(([a, b]) => (
          <rect key={a} x={a} width={b - a} y={0} height={1} />
        ))}
      </svg>
    </div>
  )
}
