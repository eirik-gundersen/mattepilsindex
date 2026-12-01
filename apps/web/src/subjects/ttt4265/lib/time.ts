// Klokker og tidspunkt. En klokke lagres som start + oppsamlet tid, så den går riktig også etter en sidelasting.
export type Clock = { acc: number; startedAt: number | null }

export const newClock = (): Clock => ({ acc: 0, startedAt: null })
export const startClock = (c: Clock, now: number): Clock => (c.startedAt === null ? { acc: c.acc, startedAt: now } : c)
export const stopClock = (c: Clock, now: number): Clock => ({ acc: elapsed(c, now), startedAt: null })
/** Millisekunder klokka har gått. */
export const elapsed = (c: Clock, now: number) => c.acc + (c.startedAt === null ? 0 : Math.max(0, now - c.startedAt))

/** 75 → «1:15», 3675 → «1:01:15». */
export function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const rest = String(s % 60).padStart(2, '0')
  return h ? `${h}:${String(m).padStart(2, '0')}:${rest}` : `${m}:${rest}`
}

/** «1:15» eller «1:01:15» → sekunder. null hvis teksten ikke er et tidspunkt. */
export function parseTime(text: string): number | null {
  const m = text.trim().match(/^(?:(\d{1,2}):(?=\d{1,2}:))?(\d{1,3}):([0-5]\d)$/)
  if (!m) return null
  if (m[1] !== undefined && Number(m[2]) > 59) return null
  return Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3])
}
