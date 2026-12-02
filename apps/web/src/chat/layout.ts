// Hvordan meldingslista vises: en dato når dagen skifter, og meldinger fra samme person rett etter hverandre slås
// sammen under ett navn. Ren kode, så den kan testes.
import type { ChatMessage } from './rules'

/** Så lenge etter forrige melding fra samme person regnes en ny melding som en fortsettelse. */
export const GROUP_MS = 5 * 60_000

export type Row = { message: ChatMessage; /** Vis navn, tid og fag over meldingen. */ head: boolean; /** Datoen over meldingen når dagen skifter. */ day?: string }

const dayKey = (at: number) => new Date(at).toLocaleDateString('nb-NO')

/** «I dag», «I går» eller «2. des.» (med år hvis det ikke er i år). */
export function dayLabel(at: number, now = Date.now()) {
  const key = dayKey(at)
  if (key === dayKey(now)) return 'I dag'
  const yesterday = new Date(now)
  yesterday.setDate(yesterday.getDate() - 1)
  if (key === dayKey(yesterday.getTime())) return 'I går'
  const d = new Date(at)
  return d.toLocaleDateString('nb-NO', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date(now).getFullYear() && { year: 'numeric' }) })
}

export function layoutRows(messages: ChatMessage[], now = Date.now()): Row[] {
  return messages.map((message, i) => {
    const prev = messages[i - 1]
    const newDay = !prev || dayKey(prev.at) !== dayKey(message.at)
    const cont = !!prev && !newDay && prev.name === message.name && prev.from === message.from && message.at - prev.at < GROUP_MS
    return { message, head: !cont, ...(newDay && { day: dayLabel(message.at, now) }) }
  })
}
