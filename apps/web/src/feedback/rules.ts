// Reglene for en tilbakemelding. Ren kode uten Cloudflare-API-er, så både nettleser, server og tester kan bruke den.
export const MAX_LENGTH = 2000
/** Så mange én IP kan sende per vindu. Romslig, fordi mange på samme nett (eduroam) kan dele IP. */
export const LIMIT = 20
export const LIMIT_WINDOW_MS = 10 * 60_000
/** Eldre tilbakemeldinger slettes når det er flere enn dette. */
export const MAX_ROWS = 5000

export type FeedbackItem = { id: number; text: string; createdAt: number }
export type AddResult = 'ok' | 'limit'

/** Teksten slik den lagres. Kaster hvis den er tom, for lang eller ikke tekst. */
export function cleanText(input: unknown): string {
  if (typeof input !== 'string') throw new Error('Tilbakemeldingen må være tekst')
  const text = input.replace(/\r\n?/g, '\n').trim()
  if (!text) throw new Error('Tilbakemeldingen er tom')
  if (text.length > MAX_LENGTH) throw new Error('Tilbakemeldingen er for lang')
  return text
}

/** Tidspunktene som fortsatt teller mot grensen. */
export const recent = (times: number[], now: number) => times.filter((t) => now - t < LIMIT_WINDOW_MS)
