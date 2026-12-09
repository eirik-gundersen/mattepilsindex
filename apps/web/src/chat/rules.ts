// Reglene for live chat: navn, grenser og meldingene mellom nettleser og server.
// Ren kode uten Cloudflare-API-er, så nettleser, server og tester kan bruke den.
import { MAX_SNAPSHOT_BYTES, type SnapshotPage } from './snapshot'
import type { NameError } from './usernames'
import type { VoiceClientEvent, VoiceError, VoiceServerEvent } from './voice'

export const MAX_LENGTH = 300
/** Så mange meldinger rommet husker. Nye brukere får de siste HISTORY. */
export const MAX_ROWS = 200
export const HISTORY = 80
/** Per tilkobling: maks BURST meldinger per BURST_WINDOW_MS. */
export const BURST = 5
export const BURST_WINDOW_MS = 15_000
/** Per IP (i minnet): romslig, fordi mange på eduroam deler IP. */
export const IP_LIMIT = 40
export const IP_WINDOW_MS = 60_000
/** Snapshots av notatsider: færre, fordi de er store. Rommet husker de siste MAX_SNAPSHOTS. */
export const SNAP_LIMIT = 3
export const SNAP_WINDOW_MS = 10 * 60_000
export const MAX_SNAPSHOTS = 50
export const MAX_TITLE = 120

/**
 * En melding. `from` er fagkoden meldingen ble sendt fra (alle fag deler ett rom). `snap` betyr at meldingen er en delt
 * notatside; selve siden hentes med get-snapshot. `gif` er en GIF fra GIPHY (gif.ts); teksten er da «[GIF] tittel».
 */
export type ChatMessage = { id: number; name: string; text: string; at: number; from?: string; snap?: { id: number; title: string }; gif?: ChatGif }

/** En GIF fra GIPHY. Bare id-en og størrelsen lagres; adressen lages av gifUrl, så ingen kan sende en vilkårlig lenke. */
export type ChatGif = { id: string; w: number; h: number }
export const GIF_ID = /^[A-Za-z0-9]{6,40}$/
/** `200w` er 200 px bred, `100w` 100 px, og `200w_s` er et stillbilde (for redusert bevegelse). */
export const gifUrl = (id: string, size: '200w' | '100w' = '200w') => `https://media.giphy.com/media/${id}/${size}.webp`
export const gifStill = (id: string) => `https://media.giphy.com/media/${id}/200w_s.gif`
export const GIF_PREFIX = '[GIF]'

/** Sjekker en GIF fra nettleseren: gyldig id og heltallsstørrelse. null hvis noe er galt. */
export function cleanGif(input: unknown): ChatGif | null {
  if (!input || typeof input !== 'object') return null
  const { id, w, h } = input as Record<string, unknown>
  const size = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n > 0 && n <= 2000
  if (typeof id !== 'string' || !GIF_ID.test(id) || !size(w) || !size(h)) return null
  return { id, w: w as number, h: h as number }
}

/** Fagkoder, som i src/subjects.ts. */
export const SUBJECT_PATTERN = /^[a-z]{2,4}\d{4}$/

/** Én person som er koblet til, med fagene de har åpne (samme navn i flere faner blir én person). */
export type Person = { name: string; from: string[] }

/**
 * Hvem du er. `name` vises i chatten: brukernavnet, eller det tilfeldige navnet til du har valgt ett.
 * `nextChange`: når brukernavnet kan byttes igjen (null hvis nå).
 */
export type Me = { name: string; username?: string | null; nextChange?: number | null }

/** Fra server til nettleser. */
export type ServerEvent =
  /** `gif`: GIF-søket er slått på (secret GIPHY_API_KEY finnes). Uten den vises ikke GIF-knappen. */
  | ({ type: 'hello'; messages: ChatMessage[]; online: number; people?: Person[]; users?: string[]; gif?: boolean } & Me)
  /** Til alle fanene til den som byttet navn. */
  | ({ type: 'me' } & Me)
  /** Alle brukernavn (de som var innom sist), til forslagene når man tagger. */
  | { type: 'users'; users: string[] }
  /** `until`: når navnet kan byttes igjen (ved name-wait). */
  | { type: 'name-error'; reason: NameError; until?: number }
  | { type: 'msg'; message: ChatMessage }
  | { type: 'online'; online: number; people?: Person[] }
  | { type: 'snapshot'; id: number; page: SnapshotPage | null }
  | { type: 'error'; reason: 'limit' | 'invalid' | 'duplicate' | 'too-big' | 'bot-busy' | 'bot-limit' | 'bot-empty' | 'bot-error' | VoiceError }
  | VoiceServerEvent

/** Fra nettleser til server. */
export type ClientEvent = { type: 'send'; text: string } | { type: 'gif'; gif: ChatGif; title?: string } | { type: 'set-name'; name: string } | { type: 'snapshot'; page: SnapshotPage } | { type: 'get-snapshot'; id: number } | VoiceClientEvent

/** Største WebSocket-melding serveren tar imot. */
export const MAX_FRAME = MAX_SNAPSHOT_BYTES + 2_000

const SAFE_URL = /^(https?:|mailto:|data:image\/(png|jpeg|webp|gif);base64,)/i

/**
 * Sjekker og vasker en snapshot før den lagres eller vises: tittel som ren tekst, blokker som en liste, og bare trygge
 * adresser i href/url (ingen javascript: eller fil:). null hvis den er ugyldig eller for stor.
 */
export function cleanSnapshot(input: unknown): SnapshotPage | null {
  if (!input || typeof input !== 'object') return null
  const { title, icon, blocks } = input as Record<string, unknown>
  if (!Array.isArray(blocks) || !blocks.length) return null
  const clean = (v: unknown, key?: string): unknown => {
    if (typeof v === 'string') return (key === 'href' || key === 'url') && v && !SAFE_URL.test(v) ? '' : v
    if (Array.isArray(v)) return v.map((x) => clean(x))
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x, k)]))
    return v
  }
  const page: SnapshotPage = {
    title: (cleanText(title) ?? 'Uten tittel').slice(0, MAX_TITLE),
    ...(typeof icon === 'string' && icon.length <= 16 && { icon }),
    blocks: clean(blocks) as unknown[],
  }
  return JSON.stringify(page).length <= MAX_SNAPSHOT_BYTES ? page : null
}

const adjectives = [
  'Søvnig', 'Forvirret', 'Sulten', 'Klønete', 'Hissig', 'Sjenert', 'Kaotisk', 'Lat', 'Gretten', 'Smørblid',
  'Bortkommen', 'Svett', 'Overmodig', 'Panisk', 'Glemsk', 'Rastløs', 'Dramatisk', 'Sær', 'Kosete', 'Tørst',
  'Desperat', 'Optimistisk', 'Pessimistisk', 'Stresset', 'Ustoppelig', 'Skjelvende', 'Hoppende', 'Sint', 'Lykkelig', 'Mystisk',
  'Hemmelig', 'Koffeinfri', 'Overarbeidet', 'Nyvasket', 'Forsinket', 'Ubesluttsom', 'Høylytt', 'Tullete', 'Bustete', 'Nervøs',
  'Selvsikker', 'Utbrent', 'Fnisete', 'Pertentlig', 'Sprø', 'Ivrig', 'Distré', 'Uthvilt', 'Ensom', 'Episk',
] as const

const animals = [

    "Nordmann",
    "Svenske",
    "Danske",
    "Finne",
    "Same",
    "Engelskmann",
    "Ire",
    "Tysker",
    "Franskmann",
    "Italiener",
    "Spanjol",
    "Polakk",
    "Russer",
    "Ukrainer",
    "Greker",
    "Tyrker",
    "Jøde",
    "Araber",
    "Kurder",
    "Perser",
    "Inder",
    "Pakistaner",
    "Kineser",
    "Japaner",
    "Koreaner",
    "Vietnameser",
    "Thai",
    "Filippiner",
    "Somalier",
    "Etiopier",
    "Egypter",
    "Marokkaner",
    "Nigerianer",
    "Amerikaner",
    "Meksikaner",
    "Brasilianer",
    "Argentiner",
    "Australier"
] as const

/** En tilfeldig id som nettleseren husker. Navnet regnes ut fra den, så ingen kan velge sitt eget navn. */
export const SEED_PATTERN = /^[a-z0-9]{12,32}$/

export function newSeed() {
  const bytes = new Uint8Array(12)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => (b % 36).toString(36)).join('')
}

function hash(s: string) {
  // FNV-1a, 32 bit.
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193)
  return h >>> 0
}

export function nameFromSeed(seed: string) {
  const h = hash(seed)
  return `${adjectives[h % adjectives.length]} ${animals[Math.floor(h / adjectives.length) % animals.length]}`
}

/** Fargetone til navnet, så folk er lette å skille. */
export const nameHue = (name: string) => hash(name) % 360

/** Teksten slik den lagres, eller null hvis den ikke kan sendes. Én linje, uten kontrolltegn. */
export function cleanText(input: unknown): string | null {
  if (typeof input !== 'string') return null
  // eslint-disable-next-line no-control-regex
  const text = input.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (!text || text.length > MAX_LENGTH) return null
  return text
}

/** Tidspunktene som fortsatt teller mot en grense. */
export const within = (times: number[], now: number, window: number) => times.filter((t) => now - t < window)
