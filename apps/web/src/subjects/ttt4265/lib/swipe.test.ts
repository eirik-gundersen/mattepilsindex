import { describe, expect, test } from 'bun:test'
import { SwipeDetector } from './swipe'

const FRAME = 33
type P = [number, number]

/** Beveger hånda fra a til b over `ms`, ett bilde per 33 ms fra t0, og returnerer sveipene. */
function move(d: SwipeDetector, a: P, b: P, ms: number, t0: number, scale?: number) {
  const out: string[] = []
  const steps = Math.max(1, Math.round(ms / FRAME))
  for (let i = 0; i <= steps; i++) {
    const k = i / steps
    const s = d.push({ x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, scale }, t0 + i * FRAME)
    if (s) out.push(s)
  }
  return out
}

/** Holder hånda i ro i `ms` og returnerer tiden etterpå. */
function hold(d: SwipeDetector, p: P, ms: number, t0: number, scale?: number) {
  let t = t0
  for (; t <= t0 + ms; t += FRAME) d.push({ x: p[0], y: p[1], scale }, t)
  return t
}

/** En detektor der hånda alt har stått rolig i a. Returnerer detektoren og tiden. */
function ready(a: P, scale?: number): [SwipeDetector, number] {
  const d = new SwipeDetector()
  return [d, hold(d, a, 300, 0, scale)]
}

/** Deterministisk støy i [-1, 1]. */
function noise(seed: number) {
  let s = seed
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648
    return (s / 2147483648) * 2 - 1
  }
}

describe('SwipeDetector', () => {
  test('rask bevegelse i alle fire retninger', () => {
    let [d, t] = ready([0.3, 0.5])
    expect(move(d, [0.3, 0.5], [0.6, 0.5], 200, t)).toEqual(['right'])
    ;[d, t] = ready([0.7, 0.5])
    expect(move(d, [0.7, 0.5], [0.4, 0.5], 200, t)).toEqual(['left'])
    ;[d, t] = ready([0.5, 0.6])
    expect(move(d, [0.5, 0.6], [0.5, 0.3], 200, t)).toEqual(['up'])
    ;[d, t] = ready([0.5, 0.3])
    expect(move(d, [0.5, 0.3], [0.5, 0.6], 200, t)).toEqual(['down'])
  })

  test('20 % av bredden på 330 ms holder', () => {
    const [d, t] = ready([0.4, 0.5])
    expect(move(d, [0.4, 0.5], [0.6, 0.5], 330, t)).toEqual(['right'])
  })

  test('for kort eller for sakte er ingen sveip', () => {
    let [d, t] = ready([0.4, 0.5])
    expect(move(d, [0.4, 0.5], [0.55, 0.5], 200, t)).toEqual([])
    ;[d, t] = ready([0.3, 0.5])
    expect(move(d, [0.3, 0.5], [0.7, 0.5], 1500, t)).toEqual([])
  })

  test('diagonal er ingen sveip', () => {
    const [d, t] = ready([0.3, 0.3])
    expect(move(d, [0.3, 0.3], [0.6, 0.6], 200, t)).toEqual([])
  })

  test('en urolig hånd gir ingen sveip', () => {
    const d = new SwipeDetector()
    const r = noise(7)
    const out: string[] = []
    // ±2 % støy pluss en langsom drift, i 10 sekunder.
    for (let t = 0; t < 10_000; t += FRAME) {
      const s = d.push({ x: 0.5 + 0.02 * r() + 0.05 * Math.sin(t / 900), y: 0.5 + 0.02 * r() }, t)
      if (s) out.push(s)
    }
    expect(out).toEqual([])
    // Men en ekte sveip etterpå går.
    const t = hold(d, [0.4, 0.5], 300, 10_000)
    expect(move(d, [0.4, 0.5], [0.65, 0.5], 200, t)).toEqual(['right'])
  })

  test('hånda må stå rolig før første sveip', () => {
    // Hånda kommer inn nedenfra og fortsetter rett opp: ingen «up».
    const d = new SwipeDetector()
    expect(move(d, [0.5, 0.75], [0.5, 0.35], 250, 0)).toEqual([])
  })

  test('tilbakebevegelsen rett etter teller ikke', () => {
    const [d, t] = ready([0.3, 0.5])
    expect(move(d, [0.3, 0.5], [0.6, 0.5], 200, t)).toEqual(['right'])
    expect(move(d, [0.6, 0.5], [0.3, 0.5], 200, t + 250)).toEqual([])
    // Tilbake ved start og rolig: begge veier går igjen.
    const t2 = hold(d, [0.3, 0.5], 300, t + 500)
    expect(move(d, [0.3, 0.5], [0.6, 0.5], 200, t2)).toEqual(['right'])
  })

  test('tilbakebevegelsen teller ikke selv om hånda venter ytterst først', () => {
    const [d, t] = ready([0.3, 0.5])
    expect(move(d, [0.3, 0.5], [0.6, 0.5], 200, t)).toEqual(['right'])
    const t2 = hold(d, [0.6, 0.5], 600, t + 233)
    expect(move(d, [0.6, 0.5], [0.3, 0.5], 200, t2)).toEqual([])
    // Etter at hånda har stått rolig ved start, går venstre.
    const t3 = hold(d, [0.3, 0.5], 300, t2 + 233)
    expect(move(d, [0.3, 0.5], [0.0, 0.5], 200, t3)).toEqual(['left'])
  })

  test('rolig retur til start gir ingen sveip når sperren slippes', () => {
    const [d, t] = ready([0.3, 0.5])
    expect(move(d, [0.3, 0.5], [0.6, 0.5], 200, t)).toEqual(['right'])
    const t2 = hold(d, [0.6, 0.5], 200, t + 233)
    const out = move(d, [0.6, 0.5], [0.3, 0.5], 200, t2)
    for (let k = t2 + 233; k <= t2 + 800; k += FRAME) {
      const s = d.push({ x: 0.3, y: 0.5 }, k)
      if (s) out.push(s)
    }
    expect(out).toEqual([])
  })

  test('clear glemmer en halvferdig bevegelse', () => {
    const [d, t] = ready([0.3, 0.5])
    expect(move(d, [0.3, 0.5], [0.42, 0.5], 100, t)).toEqual([])
    d.clear()
    expect(move(d, [0.42, 0.5], [0.52, 0.5], 100, t + 133)).toEqual([])
  })

  test('tilbakebevegelsen etter opp gir ikke ned', () => {
    const [d, t] = ready([0.5, 0.6])
    expect(move(d, [0.5, 0.6], [0.5, 0.3], 200, t)).toEqual(['up'])
    expect(move(d, [0.5, 0.3], [0.5, 0.6], 200, t + 250)).toEqual([])
  })

  test('resten av bevegelsen gir ikke en sveip til', () => {
    const [d, t] = ready([0.2, 0.5])
    // Rask start, så fortsetter hånda langsommere samme vei.
    const out = [...move(d, [0.2, 0.5], [0.45, 0.5], 165, t), ...move(d, [0.45, 0.5], [0.75, 0.5], 400, t + 198)]
    expect(out).toEqual(['right'])
  })

  test('opp og så høyre rett etter gir begge', () => {
    const [d, t] = ready([0.4, 0.6])
    expect(move(d, [0.4, 0.6], [0.4, 0.3], 200, t)).toEqual(['up'])
    const t2 = hold(d, [0.4, 0.3], 150, t + 233)
    expect(move(d, [0.4, 0.3], [0.7, 0.3], 200, t2)).toEqual(['right'])
  })

  test('korte hull i deteksjonen tåles midt i en sveip', () => {
    const [d, t] = ready([0.3, 0.5])
    const xs = [0.3, 0.36, null, null, 0.54, 0.6, 0.62]
    const out = xs.map((x, i) => d.push(x === null ? null : { x, y: 0.5 }, t + i * FRAME)).filter(Boolean)
    expect(out).toEqual(['right'])
  })

  test('hånda som kommer inn igjen etter en sveip ut av bildet, gir ikke motsatt retning', () => {
    const [d, t] = ready([0.3, 0.5])
    expect(move(d, [0.3, 0.5], [0.6, 0.5], 200, t)).toEqual(['right'])
    // Ut av bildet, inn igjen ytterst til høyre og tilbake mot midten.
    for (let i = 1; i <= 15; i++) d.push(null, t + 200 + i * FRAME)
    const t2 = hold(d, [0.65, 0.5], 300, t + 750)
    expect(move(d, [0.65, 0.5], [0.35, 0.5], 200, t2)).toEqual([])
  })

  test('lukket hånd gir ingen sveip', () => {
    const d = new SwipeDetector()
    let t = 0
    for (; t <= 300; t += FRAME) d.push({ x: 0.3, y: 0.5, open: false }, t)
    const out: string[] = []
    for (let i = 0; i <= 6; i++) {
      const s = d.push({ x: 0.3 + 0.05 * i, y: 0.5, open: false }, t + i * FRAME)
      if (s) out.push(s)
    }
    expect(out).toEqual([])
  })

  test('åpen hånd ved start holder selv om fingrene bøyes underveis', () => {
    const d = new SwipeDetector()
    let t = 0
    for (; t <= 300; t += FRAME) d.push({ x: 0.3, y: 0.5, open: true }, t)
    const out: string[] = []
    for (let i = 1; i <= 6; i++) {
      const s = d.push({ x: 0.3 + 0.05 * i, y: 0.5, open: i < 2 }, t + i * FRAME)
      if (s) out.push(s)
    }
    expect(out).toEqual(['right'])
  })

  test('rask sveip der hånda er borte (uskarp) i midten, teller', () => {
    const [d, t] = ready([0.3, 0.5])
    const xs = [0.3, 0.32, null, null, null, null, 0.6, 0.62]
    const out = xs.map((x, i) => d.push(x === null ? null : { x, y: 0.5 }, t + i * FRAME)).filter(Boolean)
    expect(out).toEqual(['right'])
  })

  test('et hopp i deteksjonen er ingen sveip', () => {
    const [d, t] = ready([0.3, 0.5])
    const out = [d.push({ x: 0.7, y: 0.5 }, t), d.push({ x: 0.7, y: 0.5 }, t + FRAME), d.push({ x: 0.71, y: 0.5 }, t + 2 * FRAME)]
    expect(out.filter(Boolean)).toEqual([])
  })

  test('håndstørrelsen skalerer avstanden', () => {
    // Nær kameraet (stor hånd): 25 % av bredden er for lite, 40 % holder.
    let [d, t] = ready([0.3, 0.5], 0.25)
    expect(move(d, [0.3, 0.5], [0.55, 0.5], 200, t, 0.25)).toEqual([])
    ;[d, t] = ready([0.3, 0.5], 0.25)
    expect(move(d, [0.3, 0.5], [0.7, 0.5], 250, t, 0.25)).toEqual(['right'])
    // Langt unna (liten hånd): 12 % holder, men ikke uten størrelse.
    ;[d, t] = ready([0.45, 0.5], 0.07)
    expect(move(d, [0.45, 0.5], [0.57, 0.5], 200, t, 0.07)).toEqual(['right'])
    ;[d, t] = ready([0.45, 0.5])
    expect(move(d, [0.45, 0.5], [0.57, 0.5], 200, t)).toEqual([])
  })

  test('urolig hånd langt unna gir ingen sveip', () => {
    const d = new SwipeDetector()
    const r = noise(3)
    const out: string[] = []
    for (let t = 0; t < 10_000; t += FRAME) {
      const s = d.push({ x: 0.5 + 0.012 * r(), y: 0.5 + 0.012 * r(), scale: 0.06 + 0.01 * r() }, t)
      if (s) out.push(s)
    }
    expect(out).toEqual([])
    const t = hold(d, [0.45, 0.5], 300, 10_000, 0.06)
    expect(move(d, [0.45, 0.5], [0.57, 0.5], 200, t, 0.06)).toEqual(['right'])
  })
})
