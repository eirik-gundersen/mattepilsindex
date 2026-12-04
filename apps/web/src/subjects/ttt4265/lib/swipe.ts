// Kjenner igjen raske sveip i lufta ut fra hvor håndflata er i kamerabildet, bilde for bilde.
// x og y måles i samme enhet (andel av bildebredden), og x er speilvendt, så «høyre» er brukerens høyre.
//
// En sveip er en rask bevegelse: minst `dist` i løpet av WINDOW ms, mest langs én akse. Med
// håndstørrelse (`scale`, håndledd til midterste knoke) er `dist` PALMS håndflater, så det kjennes
// likt nært og langt fra kameraet. Uten er den DIST av bildebredden.
//
// Feilsveip som stoppes:
// - Sveipen må starte med åpen hånd (`open`), så det ikke blir sveip når man tar hånda til tastaturet o.l.
// - Hånda må stå rolig et øyeblikk før første sveip, så det ikke blir en sveip når den kommer inn i bildet.
// - Tilbakebevegelsen: motsatt retning er sperret til hånda er tilbake ved start og står rolig, eller
//   til LOCK_MS har gått. Sperren holder også når hånda er ute av bildet en stund.
// - Resten av samme bevegelse: i REFRACT ms etter en sveip skjer ingenting, og bare punkter etter det teller.
// - Hopp i deteksjonen: ett enkelt steg mellom to bilder rett etter hverandre kan ikke stå for mer enn
//   JUMP av bevegelsen. Et steg over et hull (hånda var uskarp) er greit, det er vanlig i en rask sveip.

export type Swipe = 'left' | 'right' | 'up' | 'down'

/** Håndflata i ett bilde. `scale` er håndstørrelsen i samme enhet, om den er kjent. `open`: fingrene er strukket. */
export type Palm = { x: number; y: number; scale?: number; open?: boolean }

type Sample = { x: number; y: number; t: number; open: boolean }
type Lock = { dir: Swipe; ox: number; oy: number; ex: number; ey: number; until: number }

const WINDOW = 400
const DIST = 0.2
const PALMS = 1.2
const MIN_DIST = 0.1
const MAX_DIST = 0.32
const AXIS = 1.6
const JUMP = 0.8
const REFRACT = 250
const LOCK_MS = 3000
const STILL = 0.2 // andel av dist, men minst MIN_STILL (støyen i deteksjonen)
const MIN_STILL = 0.025
const STILL_MS = 150
const LOST_MS = 400
// To bilder med mindre mellomrom enn dette ligger rett etter hverandre (ingen tapte bilder mellom).
const NEXT_FRAME = 55
const OPPOSITE: Record<Swipe, Swipe> = { left: 'right', right: 'left', up: 'down', down: 'up' }

export class SwipeDetector {
  private samples: Sample[] = []
  private lastSeen = -Infinity
  private settled = false
  private scale: number | null = null
  private quietUntil = -Infinity
  private lock: Lock | null = null

  /** Neste bilde ved tid `t` (ms). `null` betyr ingen hånd. Returnerer sveipen om bevegelsen fullførte en. */
  push(p: Palm | null, t: number): Swipe | null {
    // Korte hull (bevegelsesuskarphet) tåles. Lengre enn LOST_MS uten hånd starter alt på nytt.
    if (t - this.lastSeen > LOST_MS) this.reset()
    if (!p) return null
    this.lastSeen = t
    if (p.scale && p.scale > 0) this.scale = this.scale === null ? p.scale : this.scale + (p.scale - this.scale) * 0.15

    this.samples.push({ x: p.x, y: p.y, t, open: p.open !== false })
    while (t - this.samples[0].t > WINDOW) this.samples.shift()

    const dist = this.dist()
    const still = this.still(t, Math.max(MIN_STILL, dist * STILL))
    if (!this.settled) {
      this.settled = still
      return null
    }
    const lock = this.lock
    if (lock && (t > lock.until || (still && this.back(lock, p)))) {
      this.lock = null
      // Tilbakebevegelsen skal ikke telle som starten på en ny sveip.
      this.samples = this.samples.slice(-1)
    }
    if (t < this.quietUntil) return null

    const hit = this.detect(dist)
    if (!hit) return null
    this.lock = { dir: OPPOSITE[hit.dir], ox: hit.from.x, oy: hit.from.y, ex: p.x, ey: p.y, until: t + LOCK_MS }
    this.quietUntil = t + REFRACT
    this.samples = []
    return hit.dir
  }

  /** Glemmer bevegelsen som pågår (f.eks. ved nytt kort), men beholder pausen og sperren. */
  clear() {
    this.samples = this.samples.slice(-1)
  }

  // Sperren mot tilbakebevegelsen beholdes: hånda som kommer inn igjen, er ofte på vei tilbake.
  private reset() {
    this.samples = []
    this.settled = false
    this.scale = null
  }

  /** Hvor langt hånda må flytte seg. */
  private dist() {
    if (this.scale === null) return DIST
    return Math.min(MAX_DIST, Math.max(MIN_DIST, PALMS * this.scale))
  }

  /** Har hånda stått innenfor `tol` de siste STILL_MS? */
  private still(t: number, tol: number) {
    const recent = this.samples.filter((s) => t - s.t <= STILL_MS)
    if (recent.length < 2 || t - recent[0].t < STILL_MS * 0.6) return false
    const xs = recent.map((s) => s.x)
    const ys = recent.map((s) => s.y)
    return Math.max(...xs) - Math.min(...xs) < tol && Math.max(...ys) - Math.min(...ys) < tol
  }

  /** Er hånda minst halvveis tilbake mot der sveipen startet? */
  private back(l: Lock, p: Palm) {
    const vx = l.ex - l.ox
    const vy = l.ey - l.oy
    return (p.x - l.ox) * vx + (p.y - l.oy) * vy <= 0.5 * (vx * vx + vy * vy)
  }

  private detect(dist: number): { dir: Swipe; from: Sample } | null {
    const s = this.samples
    const p = s[s.length - 1]
    // Eldste punkt først, så hele bevegelsen måles. Minst to steg, og ingen punkter fra før pausen.
    for (let i = 0; i < s.length - 2; i++) {
      const from = s[i]
      if (from.t < this.quietUntil || !from.open) continue
      const dx = p.x - from.x
      const dy = p.y - from.y
      const ax = Math.abs(dx)
      const ay = Math.abs(dy)
      let dir: Swipe | null = null
      if (ax >= dist - 1e-9 && ax >= AXIS * ay) dir = dx > 0 ? 'right' : 'left'
      else if (ay >= dist - 1e-9 && ay >= AXIS * ax) dir = dy > 0 ? 'down' : 'up'
      if (!dir || dir === this.lock?.dir) continue
      let step = 0
      for (let j = i + 1; j < s.length; j++) {
        if (s[j].t - s[j - 1].t > NEXT_FRAME) continue
        step = Math.max(step, Math.hypot(s[j].x - s[j - 1].x, s[j].y - s[j - 1].y))
      }
      if (step > JUMP * Math.hypot(dx, dy)) continue
      return { dir, from }
    }
    return null
  }
}
