// Klokker og tidspunkt. En klokke lagres som start + oppsamlet tid, så den går riktig også etter en sidelasting.
export type Clock = { acc: number; startedAt: number | null }

export const newClock = (): Clock => ({ acc: 0, startedAt: null })
export const startClock = (c: Clock, now: number): Clock => (c.startedAt === null ? { acc: c.acc, startedAt: now } : c)
export const stopClock = (c: Clock, now: number): Clock => ({ acc: elapsed(c, now), startedAt: null })
/** Millisekunder klokka har gått. */
export const elapsed = (c: Clock, now: number) => c.acc + (c.startedAt === null ? 0 : Math.max(0, now - c.startedAt))

// Tidspunkt som tekst er felles med andre fag (src/shared/video/time.ts).
export { formatTime, parseTime } from '#/shared/video/time'
