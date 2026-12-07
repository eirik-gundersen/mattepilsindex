// Brukernavn og tagging i live chat. Ren kode uten Cloudflare-API-er, så nettleser, server og tester kan bruke den.
//
// Brukernavnet lagres i ChatRoom (room.ts), i tabellen `users`. Er man logget inn (online lagring), hører navnet til
// kontoen, så man heter det samme på alle enheter. Ellers hører det til chat-id-en på enheten (identity.ts), og kan gå
// tapt på en ny enhet. Navnet kan byttes én gang per NAME_CHANGE_MS.
//
// Tagging skjer i nettleseren: står @brukernavn i en melding fra noen andre, pulserer skjermen (pulse.ts).
import { distance, isTypo, suggestsBot } from './pilsbot'

/** 3–20 tegn: bokstaver (også æøå), tall og _. Ingen mellomrom, så navnet kan tagges som ett ord. */
export const USERNAME = /^[A-Za-z0-9_æøåÆØÅ]{3,20}$/
export const MIN_NAME = 3
export const MAX_NAME = 20
export const NAME_CHANGE_MS = 7 * 24 * 60 * 60 * 1000
/** Per tilkobling: maks NAME_LIMIT forsøk på å sette navn per NAME_WINDOW_MS. */
export const NAME_LIMIT = 10
export const NAME_WINDOW_MS = 60_000
/** Så mange brukernavn nettleseren får til forslagene (de som var innom sist). */
export const MAX_USERS = 500
/** Navn som ikke har vært innom på så lenge, slettes og blir ledige igjen. */
export const FORGET_MS = 180 * 24 * 60 * 60 * 1000

export type NameError = 'name-invalid' | 'name-reserved' | 'name-taken' | 'name-wait' | 'name-limit'

const RESERVED = new Set(['pilsbot', 'pilsebot', 'alle', 'admin', 'mattepils', 'deg', 'meg', 'mod', 'moderator', 'system'])

/** Navnet slik det lagres, eller hvorfor det ikke går. @ foran og mellomrom rundt fjernes. */
export function checkUsername(input: unknown): { ok: true; name: string } | { ok: false; reason: 'name-invalid' | 'name-reserved' } {
  if (typeof input !== 'string') return { ok: false, reason: 'name-invalid' }
  const name = input.trim().replace(/^@/, '')
  if (!USERNAME.test(name)) return { ok: false, reason: 'name-invalid' }
  // Ingen kan hete noe som ligner Pilsbot: da ville taggen bli rettet til @pilsbot.
  if (RESERVED.has(name.toLowerCase()) || isTypo(name)) return { ok: false, reason: 'name-reserved' }
  return { ok: true, name }
}

const WORD = /[\p{L}\d_]/u
const TAGS = /@([\p{L}\d_]+)/gu
const isBot = (word: string) => /^pilse?bot$/i.test(word)

/** Hver @-tagg i teksten (ikke midt i et ord, som i e-poster). */
function tagsIn(text: string) {
  return [...text.matchAll(TAGS)].filter((m) => !m.index || !WORD.test(text[m.index - 1]))
}

/** Tagger teksten dette brukernavnet? Store og små bokstaver er likt. */
export const tagsUser = (text: string, username: string) => tagsIn(text).some((m) => m[1].toLowerCase() === username.toLowerCase())

export type Part = { text: string; tag?: 'bot' | 'user'; name?: string }

/** Teksten delt i biter, der taggene av Pilsbot og av kjente brukernavn er egne biter. */
export function splitTags(text: string, users: ReadonlyMap<string, string>): Part[] {
  const parts: Part[] = []
  let last = 0
  for (const m of tagsIn(text)) {
    const name = users.get(m[1].toLowerCase())
    const tag = isBot(m[1]) ? 'bot' : name ? 'user' : undefined
    if (!tag) continue
    if (m.index > last) parts.push({ text: text.slice(last, m.index) })
    parts.push({ text: m[0], tag, ...(name && { name }) })
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push({ text: text.slice(last) })
  return parts
}

/** Små bokstaver → navnet slik det er skrevet. */
export const userMap = (users: readonly string[]) => new Map(users.map((u) => [u.toLowerCase(), u]))

/** Hvor langt unna et navn en skrivefeil kan være. Korte ord må være nesten riktige. */
const slack = (word: string) => (word.length >= 6 ? 2 : word.length >= 4 ? 1 : 0)

export type Suggestion = { name: string; bot: boolean }

/**
 * Forslag til ordet man skriver etter @, best først: Pilsbot, så navn som starter med ordet (de som er på nett først),
 * så navn som inneholder det, så skrivefeil. Tomt ord gir Pilsbot og dem som er på nett. Ingen forslag når ordet
 * allerede er et helt navn.
 */
export function suggestTags(word: string, users: readonly string[], online: ReadonlySet<string>, max = 5): Suggestion[] {
  const w = word.toLowerCase()
  if (isBot(w) || users.some((u) => u.toLowerCase() === w)) return []
  const out: Suggestion[] = suggestsBot(word) ? [{ name: 'pilsbot', bot: true }] : []
  const byOnline = (list: string[]) => [...list.filter((u) => online.has(u.toLowerCase())), ...list.filter((u) => !online.has(u.toLowerCase()))]
  const lower = users.map((u) => [u, u.toLowerCase()] as const)
  const groups = w
    ? [
        lower.filter(([, l]) => l.startsWith(w)),
        w.length >= 2 ? lower.filter(([, l]) => !l.startsWith(w) && l.includes(w)) : [],
        lower.filter(([, l]) => !l.includes(w) && slack(w) && Math.min(distance(w, l), distance(w, l.slice(0, w.length))) <= slack(w)),
      ]
    : [lower.filter(([, l]) => online.has(l))]
  for (const g of groups) for (const u of byOnline(g.map(([u]) => u))) if (out.length < max) out.push({ name: u, bot: false })
  return out
}

/**
 * Retter tagger før meldingen sendes: @KARI blir @kari, og en skrivefeil blir navnet når bare ett navn er like nært.
 * Pilsbot rettes for seg (fixMentions i pilsbot.ts).
 */
export function fixTags(text: string, users: readonly string[]) {
  const map = userMap(users)
  return text.replace(/(^|[^\p{L}\d_])@([\p{L}\d_]+)/gu, (m, before: string, word: string) => {
    const w = word.toLowerCase()
    if (isBot(w)) return m
    const exact = map.get(w)
    if (exact) return `${before}@${exact}`
    const max = slack(w)
    if (!max) return m
    let best: string | null = null
    let bestD = Infinity
    let ties = 0
    for (const [l, u] of map) {
      const d = distance(w, l)
      if (d < bestD) [best, bestD, ties] = [u, d, 1]
      else if (d === bestD) ties++
    }
    return best && bestD <= max && ties === 1 ? `${before}@${best}` : m
  })
}
