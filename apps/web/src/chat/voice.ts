// Talekanalen i live chat: grenser, meldingene mellom nettleser og server, kostnadsvakten og SDP-hjelpere.
// Ren kode uten Cloudflare-API-er, så nettleser, server (room.ts) og tester kan bruke den.
//
// Lyden går gjennom Cloudflare Realtime SFU. Hver deltaker sender ett lydspor opp og henter de andres ned.
// Cloudflare tar betalt for trafikk ut til nettleserne: 1000 GB gratis per måned, deretter $0.05/GB, uten noe tak.
// Kostnadsvakten under stopper talekanalen lenge før gratiskvoten er brukt opp.

/** Flest samtidig i talekanalen. Trafikken vokser med n·(n−1), så taket betyr mye for kostnaden. */
export const MAX_VOICE = 25
/** Per IP: så mange forsøk på å bli med per vindu. */
export const VOICE_JOIN_LIMIT = 6
export const VOICE_JOIN_WINDOW_MS = 10 * 60_000
/** Den som ikke har snakket eller rørt siden på så lenge, kastes ut (glemte faner står ellers på hele natten). */
export const VOICE_IDLE_MS = 30 * 60_000
/** Nettleseren sier fra at brukeren er aktiv høyst så ofte. */
export const VOICE_ALIVE_MS = 5 * 60_000
/** Rommet fører forbruk og sjekker grensene så ofte mens noen er i talekanalen (alarm i Durable Object). */
export const VOICE_TICK_MS = 60_000
export const MEASURE_EVERY_MS = 5 * 60_000
export const MEASURE_STALE_MS = 20 * 60_000
export const VOICE_EVENT_LIMIT = 20
export const VOICE_EVENT_WINDOW_MS = 10_000
/** Største SDP serveren tar imot. */
export const MAX_SDP = 16_000

/**
 * Forbruket regnes per lydstrøm som går fra Cloudflare til en nettleser, med en rate godt over det en strøm faktisk
 * bruker: Opus er begrenset til 32 kbit/s (tunePublisherAnswer), og med pakkeoverhead blir det rundt 50 kbit/s mens
 * noen snakker og nesten ingenting i stillhet (DTX). Vi fører 64 kbit/s hele tiden.
 */
export const STREAM_BYTES_PER_SEC = 64_000 / 8

/**
 * Taket per kalendermåned (UTC). Cloudflare teller gratiskvoten per faktureringsperiode, som ikke trenger å starte den
 * 1. Én faktureringsperiode overlapper høyst to kalendermåneder, så den kan få høyst 2 × 400 = 800 GB fra oss, under
 * 1000 GB. Ikke øk taket over 500 GB.
 */
export const MONTH_CAP_BYTES = 400e9
/** Taket per døgn (UTC), så én travel dag ikke bruker opp måneden. */
export const DAY_CAP_BYTES = 25e9

/** En i talekanalen. `id` lages av serveren når man blir med, og er det andre bruker for å hente lyden. */
export type VoiceMember = { id: string; name: string; muted: boolean; from?: string }
/** Hvilken deltaker (id) et mottatt lydspor (mid) tilhører. */
export type VoiceTrack = { mid: string; id: string }
/** Hvorfor man ble tatt ut av talekanalen. */
export type VoiceLeft = 'leave' | 'replaced' | 'budget' | 'idle' | 'error'
export type VoiceError = 'voice-off' | 'voice-full' | 'voice-limit' | 'voice-budget' | 'voice-error' | 'voice-busy'

/**
 * Fra server til nettleser.
 * - `voice`: hvem som er inne. Sendes ved tilkobling og hver gang noe endrer seg. `open` er false når talekanalen er
 *   av (ikke satt opp, eller kostnadsvakten har stoppet den).
 * - `voice-joined`: svar på voice-join, med SFU-ens SDP-svar til sendeforbindelsen.
 * - `voice-offer`: svar på voice-sync når mottaksforbindelsen må forhandles på nytt. Nettleseren svarer med voice-answer.
 * - `voice-synced`: voice-sync (eller voice-answer) er ferdig. `tracks` er alle lydspor man nå mottar.
 * - `voice-left`: man er ikke lenger i talekanalen.
 */
export type VoiceServerEvent =
  | { type: 'voice'; members: VoiceMember[]; open: boolean }
  | { type: 'voice-joined'; id: string; sdp: string }
  | { type: 'voice-offer'; sdp: string; tracks: VoiceTrack[] }
  | { type: 'voice-synced'; tracks: VoiceTrack[] }
  | { type: 'voice-left'; reason: VoiceLeft }

/**
 * Fra nettleser til server.
 * - `voice-join`: SDP-tilbudet fra sendeforbindelsen (ett lydspor, `mid` er transceiverens mid).
 * - `voice-sync`: id-ene til deltakerne man vil høre. Serveren henter de nye og lukker de som ikke er med lenger.
 * - `voice-answer`: svaret på en voice-offer.
 * - `voice-alive`: brukeren har snakket eller rørt siden nylig.
 */
export type VoiceClientEvent =
  | { type: 'voice-join'; sdp: string; mid: string }
  | { type: 'voice-sync'; want: string[] }
  | { type: 'voice-answer'; sdp: string }
  | { type: 'voice-mute'; muted: boolean }
  | { type: 'voice-alive' }
  | { type: 'voice-leave' }

/** Forbruket rommet har ført. `at` er når det sist ble ført. */
export type VoiceUsage = { at: number; month: string; monthBytes: number; day: string; dayBytes: number }

export const utcMonth = (now: number) => new Date(now).toISOString().slice(0, 7)
export const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10)

/**
 * Fører forbruket fra `usage.at` til `now` med `streams` strømmer (antallet som gjaldt i hele perioden; kall denne før
 * antallet endres). Ny måned eller nytt døgn starter på null. Tiden føres alltid på perioden `now` er i, så det som går
 * over midnatt, havner i det nye døgnet. Det kan bare gi for mye i det nye døgnet, aldri for lite totalt.
 */
export function accrue(usage: VoiceUsage | null, now: number, streams: number): VoiceUsage {
  const month = utcMonth(now)
  const day = utcDay(now)
  const seconds = usage ? Math.max(0, now - usage.at) / 1000 : 0
  const bytes = seconds * Math.max(0, streams) * STREAM_BYTES_PER_SEC
  return {
    at: now,
    month,
    monthBytes: (usage?.month === month ? usage.monthBytes : 0) + bytes,
    day,
    dayBytes: (usage?.day === day ? usage.dayBytes : 0) + bytes,
  }
}

/** Hvilket tak som er nådd, eller null hvis talekanalen kan brukes. */
export function overBudget(usage: VoiceUsage | null, now: number): 'month' | 'day' | null {
  if (!usage) return null
  if (usage.month === utcMonth(now) && usage.monthBytes >= MONTH_CAP_BYTES) return 'month'
  if (usage.day === utcDay(now) && usage.dayBytes >= DAY_CAP_BYTES) return 'day'
  return null
}

export function measurementStale(measured: VoiceUsage | null, now: number): boolean {
  return !measured || now - measured.at >= MEASURE_STALE_MS
}

export function voiceBudget(estimate: VoiceUsage | null, measured: VoiceUsage | null, now: number) {
  return overBudget(estimate, now) ?? overBudget(measured, now) ?? (measurementStale(measured, now) ? 'stale' : null)
}

const record = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined

/** Avvis delvise svar, ellers kan en manglende måling se ut som null trafikk. */
export function parseMeasuredUsage(value: unknown, at: number): VoiceUsage {
  const reply = record(value)
  const errors = reply?.errors
  const accounts = record(record(reply?.data)?.viewer)?.accounts
  const account = Array.isArray(accounts) && accounts.length === 1 ? record(accounts[0]) : undefined
  if ((errors != null && !(Array.isArray(errors) && errors.length === 0)) || !account) {
    throw new Error('Ugyldig svar fra trafikkanalysen')
  }

  const month = utcMonth(at)
  const day = utcDay(at)
  let monthBytes = 0
  let dayBytes = 0
  for (const groups of [account.sfu, account.turn]) {
    if (!Array.isArray(groups) || groups.length >= 1000) throw new Error('Ufullstendig trafikkanalyse')
    for (const entry of groups) {
      const group = record(entry)
      const date = record(group?.dimensions)?.date
      const bytes = record(group?.sum)?.egressBytes
      if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date < `${month}-01` || date > day
        || typeof bytes !== 'number' || !Number.isSafeInteger(bytes) || bytes < 0) {
        throw new Error('Ugyldig trafikkmåling')
      }
      monthBytes += bytes
      if (date === day) dayBytes += bytes
    }
  }
  return { at, month, monthBytes, day, dayBytes }
}

const lines = (sdp: string) => sdp.split(/\r?\n/).filter((l) => l !== '')

/** Et tilbud fra en nettleser som bare sender lyd: minst én m=audio og ingen video eller datakanaler. */
export function isAudioOffer(sdp: unknown): sdp is string {
  if (typeof sdp !== 'string' || !sdp.startsWith('v=0') || sdp.length > MAX_SDP) return false
  const media = lines(sdp).filter((l) => l.startsWith('m='))
  return media.length > 0 && media.every((l) => l.startsWith('m=audio '))
}

/** Et SDP-svar fra en nettleser (voice-answer). Mottaksforbindelsen har bare lyd. */
export const isSdp = (sdp: unknown): sdp is string => typeof sdp === 'string' && sdp.startsWith('v=0') && sdp.length <= MAX_SDP

/**
 * Justerer SFU-ens svar til sendeforbindelsen før nettleseren får det. Nettleseren følger det den andre siden ber om:
 * - Opus med høyst 32 kbit/s og DTX (nesten ingen trafikk i stillhet), mono.
 * - b=AS/b=TIAS på lydseksjonen som et ekstra tak (Chrome og Firefox).
 * En nettleser som er laget for å jukse, kan overse dette; derfor fører kostnadsvakten en fast rate per strøm uansett.
 */
export function tunePublisherAnswer(sdp: string, kbps = 32): string {
  const out: string[] = []
  let audio = false
  const opus = new Set<string>()
  for (const l of lines(sdp)) {
    const m = /^a=rtpmap:(\d+) opus\//i.exec(l)
    if (m) opus.add(m[1])
  }
  for (const l of lines(sdp)) {
    if (l.startsWith('m=')) audio = l.startsWith('m=audio ')
    if (audio && l.startsWith('b=')) continue
    const fmtp = /^a=fmtp:(\d+) (.*)$/.exec(l)
    if (audio && fmtp && opus.has(fmtp[1])) {
      const params = new Map(fmtp[2].split(';').map((p) => p.trim().split('=') as [string, string]).filter(([k]) => k))
      params.set('usedtx', '1')
      params.set('maxaveragebitrate', String(kbps * 1000))
      params.set('stereo', '0')
      out.push(`a=fmtp:${fmtp[1]} ${[...params].map(([k, v]) => (v === undefined ? k : `${k}=${v}`)).join(';')}`)
      continue
    }
    out.push(l)
    const rtpmap = /^a=rtpmap:(\d+) opus\//i.exec(l)
    if (audio && rtpmap && !lines(sdp).some((x) => x.startsWith(`a=fmtp:${rtpmap[1]} `)))
      out.push(`a=fmtp:${rtpmap[1]} usedtx=1;maxaveragebitrate=${kbps * 1000};stereo=0`)
    // b= skal stå etter c= i en mediaseksjon.
    if (audio && l.startsWith('c=')) out.push(`b=AS:${kbps + 8}`, `b=TIAS:${kbps * 1000}`)
  }
  return out.join('\r\n') + '\r\n'
}
