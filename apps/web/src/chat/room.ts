// Ett chatterom for alle fag (navnet 'alle'). Hver melding husker faget den ble sendt fra, som src/server.ts setter.
// Rommet er et Durable Object med SQLite og WebSockets (hibernation, så tilkoblinger som venter koster ingenting).
// Opprettes av migreringen i wrangler.jsonc ved deploy.
//
// Lagrer navn, fag, tekst og tidspunkt for de siste MAX_ROWS meldingene, og de siste MAX_SNAPSHOTS delte notatsidene.
// IP-en brukes bare til å bremse spam: den ligger som en hash i minnet og på tilkoblingen, og skrives aldri til lageret.
//
// Brukernavn (usernames.ts) ligger i tabellen `users`, med nøkkelen `k:<konto-id>` når man er logget inn (server.ts slår
// opp kontoen fra cookien) og ellers `s:<chat-id>`. Logger man inn, flyttes navnet fra enheten til kontoen.
//
// Pilsbot (pilsbot.ts) svarer når en melding inneholder @pilsbot, innenfor det felles AI-budsjettet (src/ai/budget.ts).
import { DurableObject } from 'cloudflare:workers'
import {
  BURST,
  BURST_WINDOW_MS,
  HISTORY,
  IP_LIMIT,
  IP_WINDOW_MS,
  MAX_FRAME,
  MAX_ROWS,
  MAX_SNAPSHOTS,
  SEED_PATTERN,
  SUBJECT_PATTERN,
  SNAP_LIMIT,
  SNAP_WINDOW_MS,
  GIF_PREFIX,
  cleanGif,
  cleanSnapshot,
  cleanText,
  nameFromSeed,
  within,
  type ChatGif,
  type ChatMessage,
  type ClientEvent,
  type Me,
  type Person,
  type ServerEvent,
} from './rules'
import { run } from '#/ai/budget'
import { BOT_LIMIT, BOT_NAME, BOT_WINDOW_MS, CONTEXT_MESSAGES, MAX_OUTPUT_TOKENS, buildMessages, mentionsBot, replyText } from './pilsbot'
import { Sfu, SfuPullError, measureRealtimeUsage } from './sfu'
import {
  MAX_VOICE, MEASURE_EVERY_MS, VOICE_EVENT_LIMIT, VOICE_EVENT_WINDOW_MS,
  VOICE_IDLE_MS, VOICE_JOIN_LIMIT, VOICE_JOIN_WINDOW_MS, VOICE_TICK_MS,
  accrue, isAudioOffer, isSdp, measurementStale, overBudget, tunePublisherAnswer, voiceBudget,
  type VoiceClientEvent, type VoiceLeft, type VoiceMember, type VoiceTrack, type VoiceUsage,
} from './voice'
import { planPulls } from './voice-room'
import { FORGET_MS, MAX_USERS, NAME_CHANGE_MS, NAME_LIMIT, NAME_WINDOW_MS, checkUsername } from './usernames'

type Voice = { id: string; pub: string; mid: string; sub?: string; pulls: VoiceTrack[]; muted: boolean; alive: number; awaiting?: boolean }
type Attachment = { name: string; key: string; ip: string; names?: number[]; from?: string; sent: number[]; snaps?: number[]; asks?: number[]; last?: string; voice?: Voice }
type Row = { id: number; name: string; text: string; at: number; src: string | null; snap_id: number | null; snap_title: string | null; gif: string | null }
type UserRow = { key: string; name: string; changed_at: number }
type VoiceSocket = { ws: WebSocket; a: Attachment; voice: Voice }
type VoiceClose = { session: string; mids: string[] }

/** Konto-id-er fra D1 (crypto.randomUUID). */
const KONTO_PATTERN = /^[0-9a-f-]{36}$/

const ipKey = (ip: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < ip.length; i++) h = Math.imul(h ^ ip.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

export class ChatRoom extends DurableObject {
  private byIp = new Map<string, number[]>()
  private asksByIp = new Map<string, number[]>()
  private botBusy = false
  private sfu?: Sfu
  private analytics?: { accountId: string; token: string }
  private voiceQueue = Promise.resolve()
  private joinsByIp = new Map<string, number[]>()
  private voiceEvents = new WeakMap<WebSocket, number[]>()
  private closedVoice = new WeakSet<WebSocket>()
  private closingVoice = new Map<WebSocket, Voice>()
  private lastVoiceOpen?: boolean

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    const { sql } = ctx.storage
    sql.exec('CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)')
    // Delte notatsider (snapshots). Kolonnene kom etter at tabellen fantes, så de legges til hvis de mangler.
    const cols = sql.exec<{ name: string }>('PRAGMA table_info(messages)').toArray().map((c) => c.name)
    if (!cols.includes('snap_id')) sql.exec('ALTER TABLE messages ADD COLUMN snap_id INTEGER')
    if (!cols.includes('snap_title')) sql.exec('ALTER TABLE messages ADD COLUMN snap_title TEXT')
    if (!cols.includes('src')) sql.exec('ALTER TABLE messages ADD COLUMN src TEXT')
    // GIF fra GIPHY som JSON ({ id, w, h }), sjekket med cleanGif.
    if (!cols.includes('gif')) sql.exec('ALTER TABLE messages ADD COLUMN gif TEXT')
    sql.exec('CREATE TABLE IF NOT EXISTS snapshots (id INTEGER PRIMARY KEY AUTOINCREMENT, json TEXT NOT NULL, at INTEGER NOT NULL)')
    sql.exec('CREATE TABLE IF NOT EXISTS users (key TEXT PRIMARY KEY, name TEXT NOT NULL, lower TEXT NOT NULL UNIQUE, changed_at INTEGER NOT NULL, seen_at INTEGER NOT NULL)')
    sql.exec('CREATE TABLE IF NOT EXISTS voice_usage (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, month TEXT NOT NULL, monthBytes REAL NOT NULL, day TEXT NOT NULL, dayBytes REAL NOT NULL)')
    sql.exec('CREATE TABLE IF NOT EXISTS voice_measured (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, month TEXT NOT NULL, monthBytes REAL NOT NULL, day TEXT NOT NULL, dayBytes REAL NOT NULL)')
    sql.exec('CREATE TABLE IF NOT EXISTS voice_sessions (session TEXT PRIMARY KEY, at INTEGER NOT NULL)')
    sql.exec('CREATE TABLE IF NOT EXISTS voice_orphans (session TEXT NOT NULL, mid TEXT NOT NULL, PRIMARY KEY (session, mid))')
    // Ta med økter og spor som allerede fantes før øktregisteret.
    sql.exec('INSERT OR IGNORE INTO voice_sessions (session, at) SELECT DISTINCT session, 0 FROM voice_orphans')
    for (const ws of ctx.getWebSockets()) {
      const voice = (ws.deserializeAttachment() as Attachment | null)?.voice
      if (voice) {
        this.rememberVoiceSession(voice.pub)
        if (voice.sub) this.rememberVoiceSession(voice.sub)
      }
    }
    const appId = env.REALTIME_SFU_APP_ID?.trim()
    const token = env.REALTIME_SFU_APP_TOKEN?.trim()
    if (appId && token) this.sfu = new Sfu(appId, token)
    const accountId = env.CF_ACCOUNT_ID?.trim()
    const analyticsToken = env.CF_ANALYTICS_TOKEN?.trim()
    if (accountId && analyticsToken) this.analytics = { accountId, token: analyticsToken }
    // Svarer på ping uten å vekke objektet.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  async fetch(request: Request) {
    if (request.headers.get('upgrade') !== 'websocket') return new Response('Forventet WebSocket', { status: 426 })
    const params = new URL(request.url).searchParams
    const seed = params.get('id') ?? ''
    const fra = params.get('fra') ?? ''
    const konto = params.get('konto') ?? ''
    if (!SEED_PATTERN.test(seed)) return new Response('Ugyldig id', { status: 400 })

    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    const user = this.claimUser(seed, KONTO_PATTERN.test(konto) ? konto : null)
    const me = this.me(user.row, seed)
    const from = SUBJECT_PATTERN.test(fra) ? fra : undefined
    server.serializeAttachment({ name: me.name, key: user.key, ip: ipKey(request.headers.get('cf-connecting-ip') ?? 'ukjent'), from, sent: [] } satisfies Attachment)
    this.send(server, { type: 'hello', ...me, users: this.users(), messages: this.history(), ...this.presence(), gif: !!this.env.GIPHY_API_KEY?.trim() })
    const voice = this.voiceEvent()
    this.send(server, voice)
    this.broadcastVoiceIfChanged(server)
    this.broadcast({ type: 'online', ...this.presence() })
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string') return this.send(ws, { type: 'error', reason: 'invalid' })
    if (data.length > MAX_FRAME) return this.send(ws, { type: 'error', reason: 'too-big' })
    let event: ClientEvent
    try {
      event = JSON.parse(data)
    } catch {
      return this.send(ws, { type: 'error', reason: 'invalid' })
    }
    // Etter budsjettstopp kan neste chatmelding varsle om at en ny periode har startet.
    if (this.sfu && this.lastVoiceOpen !== true) this.broadcastVoiceIfChanged()
    if (event?.type === 'get-snapshot') return this.getSnapshot(ws, event.id)
    if (event?.type === 'snapshot') return this.addSnapshot(ws, event.page)
    if (event?.type === 'set-name') return this.setName(ws, event.name)
    switch (event?.type) {
      case 'voice-join':
      case 'voice-sync':
      case 'voice-answer':
      case 'voice-mute':
      case 'voice-alive':
      case 'voice-leave': {
        // Brems før køen, så muting ikke kan fylle den med kringkastinger.
        const now = Date.now()
        const recent = within(this.voiceEvents.get(ws) ?? [], now, VOICE_EVENT_WINDOW_MS)
        if (recent.length >= VOICE_EVENT_LIMIT) return this.send(ws, { type: 'error', reason: 'voice-limit' })
        this.voiceEvents.set(ws, [...recent, now])
        return this.queueVoice(() => this.handleVoice(ws, event))
      }
    }
    if (event?.type === 'gif') {
      const gif = cleanGif(event.gif)
      if (!gif) return this.send(ws, { type: 'error', reason: 'invalid' })
      const title = cleanText(typeof event.title === 'string' ? event.title.slice(0, 80) : '') ?? 'GIF'
      this.post(ws, `${GIF_PREFIX} ${title}`, gif)
      return
    }
    if (event?.type !== 'send') return
    const text = cleanText(event.text)
    if (!text) return this.send(ws, { type: 'error', reason: 'invalid' })
    if (this.post(ws, text) && mentionsBot(text)) await this.askBot(ws)
  }

  /** Lagrer og sender en melding, innenfor grensene. true hvis den ble sendt. */
  private post(ws: WebSocket, text: string, gif?: ChatGif): boolean {
    const a = ws.deserializeAttachment() as Attachment
    const now = Date.now()
    const sent = within(a.sent, now, BURST_WINDOW_MS)
    const ip = within(this.byIp.get(a.ip) ?? [], now, IP_WINDOW_MS)
    const last = gif ? `gif:${gif.id}` : text
    const refused = sent.length >= BURST || ip.length >= IP_LIMIT ? 'limit' : a.last === last ? 'duplicate' : null
    if (refused) {
      this.send(ws, { type: 'error', reason: refused })
      return false
    }

    const { sql } = this.ctx.storage
    const id = sql
      .exec<{ id: number }>('INSERT INTO messages (name, text, at, src, gif) VALUES (?, ?, ?, ?, ?) RETURNING id', a.name, text, now, a.from ?? null, gif ? JSON.stringify(gif) : null)
      .one().id
    sql.exec('DELETE FROM messages WHERE id <= ?', id - MAX_ROWS)
    ws.serializeAttachment({ ...a, sent: [...sent, now], last } satisfies Attachment)
    this.byIp.set(a.ip, [...ip, now])
    this.broadcast({ type: 'msg', message: { id, name: a.name, text, at: now, ...(a.from && { from: a.from }), ...(gif && { gif }) } })
    return true
  }

  async webSocketClose(ws: WebSocket) {
    this.broadcast({ type: 'online', ...this.presence(ws) }, ws)
    await this.disconnectVoice(ws)
  }

  async webSocketError(ws: WebSocket) {
    this.broadcast({ type: 'online', ...this.presence(ws) }, ws)
    await this.disconnectVoice(ws)
  }

  async alarm() {
    await this.queueVoice(async () => {
      await this.ensureVoiceAlarm()
      await this.measureVoice()
      const now = Date.now()
      const budget = this.voiceBudgetReached(now)
      const members = this.voiceSockets()
      const idle = members.filter(({ voice }) => voice.alive < now - VOICE_IDLE_MS)
      const enabled = this.sfu && this.analytics
      const closes = this.detachVoice(budget || !enabled ? members : idle, !enabled ? 'error' : budget ? 'budget' : 'idle')
      await this.closeVoiceTracks(closes)
      for (const [ip, joins] of this.joinsByIp) {
        if (!within(joins, now, VOICE_JOIN_WINDOW_MS).length) this.joinsByIp.delete(ip)
      }
      await this.sweepVoiceSessions()
    })
  }

  private queueVoice(operation: () => Promise<void>) {
    // Bare talekanalen venter på SFU. Tekstchatten kan fortsette imens.
    const next = this.voiceQueue.then(async () => {
      this.lastVoiceOpen ??= this.voiceEvent().open
      try {
        await operation()
      } finally {
        const members = this.voiceSockets()
        if (members.length) {
          if (!this.sfu || !this.analytics) await this.closeVoiceTracks(this.detachVoice(members, 'error'))
          else if (this.voiceBudgetReached()) await this.closeVoiceTracks(this.detachVoice(members, 'budget'))
        }
        this.broadcastVoiceIfChanged()
        await this.ensureVoiceAlarm()
      }
    })
    this.voiceQueue = next.catch(() => {})
    return next
  }

  private voiceAttachment(ws: WebSocket): Attachment | undefined {
    if (ws.readyState === WebSocket.OPEN && !this.closedVoice.has(ws)) {
      return ws.deserializeAttachment() as Attachment | undefined
    }
  }

  private voiceSockets(): VoiceSocket[] {
    return this.ctx.getWebSockets().flatMap((ws) => {
      const a = this.voiceAttachment(ws)
      return a?.voice ? [{ ws, a, voice: a.voice }] : []
    })
  }

  private voiceUsage() {
    return this.ctx.storage.sql.exec<VoiceUsage>('SELECT at, month, monthBytes, day, dayBytes FROM voice_usage WHERE id = 1').toArray()[0] ?? null
  }

  private measuredVoiceUsage() {
    return this.ctx.storage.sql.exec<VoiceUsage>('SELECT at, month, monthBytes, day, dayBytes FROM voice_measured WHERE id = 1').toArray()[0] ?? null
  }

  private async measureVoice() {
    if (!this.sfu || !this.analytics) return
    const { kv, sql } = this.ctx.storage
    const now = Date.now()
    const last = kv.get<number>('voice_measure_attempt')
    if (last !== undefined && now - last < MEASURE_EVERY_MS) return
    // Lagre også mislykkede forsøk, slik at nye innmeldinger ikke hamrer på API-et.
    kv.put('voice_measure_attempt', now)
    const usage = await measureRealtimeUsage(this.analytics.accountId, this.analytics.token, now).catch(() => null)
    if (!usage) return
    sql.exec(
      'INSERT OR REPLACE INTO voice_measured (id, at, month, monthBytes, day, dayBytes) VALUES (1, ?, ?, ?, ?, ?)',
      usage.at, usage.month, usage.monthBytes, usage.day, usage.dayBytes,
    )
  }

  private streams() {
    let count = this.ctx.storage.sql.exec<{ count: number }>('SELECT count(*) AS count FROM voice_orphans').one().count
    // En lukket socket kan fortsatt ha lydspor mens den venter på køen.
    for (const voice of this.closingVoice.values()) count += voice.pulls.length
    for (const ws of this.ctx.getWebSockets()) {
      if (!this.closedVoice.has(ws)) count += (ws.deserializeAttachment() as Attachment | null)?.voice?.pulls.length ?? 0
    }
    return count
  }

  private accrueVoice(now = Date.now()) {
    const usage = accrue(this.voiceUsage(), now, this.streams())
    this.ctx.storage.sql.exec(
      'INSERT OR REPLACE INTO voice_usage (id, at, month, monthBytes, day, dayBytes) VALUES (1, ?, ?, ?, ?, ?)',
      usage.at, usage.month, usage.monthBytes, usage.day, usage.dayBytes,
    )
    return usage
  }

  private voiceEvent() {
    const members: VoiceMember[] = this.voiceSockets().map(({ a, voice }) => ({
      id: voice.id, name: a.name, from: a.from, muted: voice.muted,
    }))
    const now = Date.now()
    const estimate = this.voiceUsage()
    const measured = this.measuredVoiceUsage()
    // Et tomt rom kan hente en fersk måling når den første prøver å bli med.
    const budget = !members.length && measurementStale(measured, now) ? overBudget(estimate, now) : voiceBudget(estimate, measured, now)
    const open = !!this.sfu && !!this.analytics && !budget
    return { type: 'voice', members, open } as const
  }

  private broadcastVoice(except?: WebSocket) {
    const event = this.voiceEvent()
    this.lastVoiceOpen = event.open
    this.broadcast(event, except)
  }

  private broadcastVoiceIfChanged(except?: WebSocket) {
    const event = this.voiceEvent()
    if (this.lastVoiceOpen !== event.open) this.broadcast(event, except)
    this.lastVoiceOpen = event.open
  }

  private async ensureVoiceAlarm() {
    const { sql } = this.ctx.storage
    if (!this.voiceSockets().length && !this.closingVoice.size
      && !sql.exec('SELECT 1 FROM voice_sessions LIMIT 1').toArray().length
      && !sql.exec('SELECT 1 FROM voice_orphans LIMIT 1').toArray().length) return
    // Behold fristen selv om rommet får mange meldinger mellom alarmene.
    if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(Date.now() + VOICE_TICK_MS)
  }

  private voiceBudgetReached(now = Date.now()) {
    return !!voiceBudget(this.accrueVoice(now), this.measuredVoiceUsage(), now)
  }

  private async handleVoice(ws: WebSocket, event: VoiceClientEvent) {
    const a = this.voiceAttachment(ws)
    if (!a) return
    if (event.type === 'voice-join') return this.joinVoice(ws, event)
    const voice = a.voice
    if (!voice) return
    switch (event.type) {
      case 'voice-mute':
        if (typeof event.muted !== 'boolean' || event.muted === voice.muted) return
        ws.serializeAttachment({ ...a, voice: { ...voice, muted: event.muted } } satisfies Attachment)
        this.broadcastVoice()
        return
      case 'voice-alive':
        ws.serializeAttachment({ ...a, voice: { ...voice, alive: Date.now() } } satisfies Attachment)
        return
      case 'voice-leave':
        return this.closeVoiceTracks(this.detachVoice([{ ws, voice }], 'leave'))
      case 'voice-sync':
        if (!this.sfu || !this.analytics) return this.send(ws, { type: 'error', reason: 'voice-off' })
        if (this.voiceBudgetReached()) return this.send(ws, { type: 'error', reason: 'voice-budget' })
        if (voice.awaiting) return this.send(ws, { type: 'error', reason: 'voice-busy' })
        if (!Array.isArray(event.want)) return this.send(ws, { type: 'error', reason: 'voice-error' })
        break
      case 'voice-answer':
        if (!voice.awaiting || !voice.sub) return
        if (!this.sfu || !this.analytics) return this.send(ws, { type: 'error', reason: 'voice-off' })
        if (this.voiceBudgetReached()) return this.send(ws, { type: 'error', reason: 'voice-budget' })
        if (!isSdp(event.sdp)) return this.send(ws, { type: 'error', reason: 'voice-error' })
        break
    }
    try {
      if (!this.sfu) throw new Error('Talekanalen er av')
      if (event.type === 'voice-sync') await this.syncVoice(ws, voice.id, event.want, this.sfu)
      else if (voice.sub) {
        await this.sfu.renegotiate(voice.sub, event.sdp)
        const current = this.voiceAttachment(ws)
        if (current?.voice?.id !== voice.id) return
        ws.serializeAttachment({ ...current, voice: { ...current.voice, awaiting: false } } satisfies Attachment)
        this.send(ws, { type: 'voice-synced', tracks: current.voice.pulls })
      }
    } catch {
      const current = this.voiceAttachment(ws)
      if (current?.voice?.id !== voice.id) return
      this.send(ws, { type: 'error', reason: 'voice-error' })
      await this.closeVoiceTracks(this.detachVoice([{ ws, voice: current.voice }], 'error'))
    }
  }

  private async joinVoice(ws: WebSocket, { sdp, mid }: Extract<VoiceClientEvent, { type: 'voice-join' }>) {
    if (!this.sfu || !this.analytics) return this.send(ws, { type: 'error', reason: 'voice-off' })
    if (!isAudioOffer(sdp) || typeof mid !== 'string' || !mid || mid.length > 16) {
      return this.send(ws, { type: 'error', reason: 'voice-error' })
    }
    const a = this.voiceAttachment(ws)
    if (!a) return
    if (measurementStale(this.measuredVoiceUsage(), Date.now())) await this.measureVoice()
    if (!this.voiceAttachment(ws)) return
    if (this.voiceBudgetReached()) return this.send(ws, { type: 'error', reason: 'voice-budget' })
    const now = Date.now()
    const recent = within(this.joinsByIp.get(a.ip) ?? [], now, VOICE_JOIN_WINDOW_MS)
    if (recent.length >= VOICE_JOIN_LIMIT) return this.send(ws, { type: 'error', reason: 'voice-limit' })
    this.joinsByIp.set(a.ip, [...recent, now])
    const members = this.voiceSockets()
    const replaced = members.filter((member) => member.a.name === a.name)
    if (members.length - replaced.length >= MAX_VOICE) return this.send(ws, { type: 'error', reason: 'voice-full' })

    let closes: VoiceClose[] = []
    try {
      await this.closeVoiceTracks(this.detachVoice(replaced, 'replaced', ws))
      const ready = this.voiceAttachment(ws)
      if (!ready || ready.voice) return
      if (this.voiceBudgetReached()) return this.send(ws, { type: 'error', reason: 'voice-budget' })
      const pub = await this.createVoiceSession(this.sfu)
      const connected = this.voiceAttachment(ws)
      if (!connected || connected.voice) return
      if (this.voiceBudgetReached()) return this.send(ws, { type: 'error', reason: 'voice-budget' })
      closes = [{ session: pub, mids: [mid] }]
      const answer = tunePublisherAnswer(await this.sfu.publish(pub, sdp, mid))
      const current = this.voiceAttachment(ws)
      if (current && !current.voice) {
        if (this.voiceBudgetReached()) this.send(ws, { type: 'error', reason: 'voice-budget' })
        else {
          const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
          ws.serializeAttachment({ ...current, voice: { id, pub, mid, pulls: [], muted: false, alive: Date.now() } } satisfies Attachment)
          this.send(ws, { type: 'voice-joined', id, sdp: answer })
          this.broadcastVoice()
          return
        }
      }
    } catch {
      if (this.voiceAttachment(ws)) this.send(ws, { type: 'error', reason: 'voice-error' })
    }
    if (closes.length) {
      this.accrueVoice()
      this.stageVoiceCloses(closes)
      await this.closeVoiceTracks(closes)
    }
  }

  private async syncVoice(ws: WebSocket, id: string, want: string[], sfu: Sfu) {
    let current = this.voiceAttachment(ws)
    if (current?.voice?.id !== id) return
    let voice = current.voice
    let targets = new Map(this.voiceSockets().map(({ voice }) => [voice.id, voice.pub]))
    const { remove, add } = planPulls(want, voice.pulls, new Set(targets.keys()), id)
    let sub = voice.sub
    if (sub) {
      const pending = this.ctx.storage.sql.exec<{ mid: string }>('SELECT mid FROM voice_orphans WHERE session = ?', sub).toArray()
      const mids = [...pending.map(({ mid }) => mid), ...remove]
      if (mids.length) {
        this.accrueVoice()
        const closes = [{ session: sub, mids }]
        this.stageVoiceCloses(closes)
        ws.serializeAttachment({ ...current, voice: { ...voice, pulls: voice.pulls.filter((track) => !remove.includes(track.mid)) } } satisfies Attachment)
        await this.closeVoiceTracks(closes)
        current = this.voiceAttachment(ws)
        if (current?.voice?.id !== id) return
        voice = current.voice
        if (this.ctx.storage.sql.exec('SELECT 1 FROM voice_orphans WHERE session = ? LIMIT 1', sub).toArray().length) {
          throw new Error('Mottaksøkten har spor som ikke kunne lukkes')
        }
      }
    }
    if (this.voiceBudgetReached()) return this.send(ws, { type: 'error', reason: 'voice-budget' })
    if (!add.length) return this.send(ws, { type: 'voice-synced', tracks: voice.pulls })

    if (!sub) {
      sub = await this.createVoiceSession(sfu)
      current = this.voiceAttachment(ws)
      if (current?.voice?.id !== id) return
      voice = { ...current.voice, sub }
      ws.serializeAttachment({ ...current, voice } satisfies Attachment)
    }
    // En utgiver kan ha koblet fra mens vi ventet på SFU.
    targets = new Map(this.voiceSockets().map(({ voice }) => [voice.id, voice.pub]))
    const ids = add.filter((id) => targets.has(id))
    if (this.voiceBudgetReached()) return this.send(ws, { type: 'error', reason: 'voice-budget' })
    if (!ids.length) return this.send(ws, { type: 'voice-synced', tracks: voice.pulls })
    const items = ids.map((id) => ({ sessionId: targets.get(id)!, trackName: 'mic' as const }))
    let result
    try {
      result = await sfu.pull(sub, items)
    } catch (error) {
      const retained = new Set(voice.pulls.map(({ mid }) => mid))
      if (error instanceof SfuPullError && error.mids.length) {
        const mids = error.mids.filter((mid) => !retained.has(mid))
        if (mids.length) {
          this.accrueVoice()
          const closes = [{ session: sub, mids }]
          this.stageVoiceCloses(closes)
          await this.closeVoiceTracks(closes)
        }
      } else {
        // SFU kan ha opprettet spor selv om svaret gikk tapt.
        await this.reconcileVoiceSession(sfu, sub, retained)
      }
      throw error
    }
    current = this.voiceAttachment(ws)
    const added = result.tracks.flatMap(({ mid, error }, i) => mid && !error ? [{ mid, id: ids[i] }] : [])
    const active = new Set(this.voiceSockets().map(({ voice }) => voice.id))
    const keep = current?.voice?.id === id ? added.filter((track) => active.has(track.id)) : []
    const retainedMids = new Set([...voice.pulls, ...keep].map(({ mid }) => mid))
    const drop = [...new Set(result.tracks.flatMap(({ mid }) => mid && !retainedMids.has(mid) ? [mid] : []))]
    const budget = this.voiceBudgetReached()
    const closes = drop.length ? [{ session: sub, mids: drop }] : []
    this.stageVoiceCloses(closes)
    if (current?.voice?.id === id) {
      const tracks = [...current.voice.pulls, ...keep]
      const awaiting = result.requiresImmediateRenegotiation
      ws.serializeAttachment({ ...current, voice: { ...current.voice, pulls: tracks, awaiting } } satisfies Attachment)
      if (budget) this.send(ws, { type: 'error', reason: 'voice-budget' })
      else if (!awaiting) this.send(ws, { type: 'voice-synced', tracks })
      else if (result.sdp) this.send(ws, { type: 'voice-offer', sdp: result.sdp, tracks })
    }
    await this.closeVoiceTracks(closes)
    if (!budget && result.requiresImmediateRenegotiation && !result.sdp) throw new Error('SFU mangler lydtilbud')
  }

  private disconnectVoice(ws: WebSocket) {
    if (this.closedVoice.has(ws)) return
    const a = ws.deserializeAttachment() as Attachment | null
    this.closedVoice.add(ws)
    const voice = a?.voice
    if (!voice) return
    // Behold mottatte spor i tellingen selv om socketen forsvinner fra getWebSockets().
    this.closingVoice.set(ws, voice)
    return this.queueVoice(() => this.closeVoiceTracks(this.detachVoice([{ ws, voice }])))
  }

  private detachVoice(members: Pick<VoiceSocket, 'ws' | 'voice'>[], reason?: VoiceLeft, silent?: WebSocket): VoiceClose[] {
    if (!members.length) return []
    this.accrueVoice()
    const ids = new Set(members.map(({ voice }) => voice.id))
    const others = this.voiceSockets().filter(({ voice }) => !ids.has(voice.id))
    const closes: VoiceClose[] = []
    for (const { voice } of members) {
      closes.push({ session: voice.pub, mids: [voice.mid] })
      if (voice.sub && voice.pulls.length) closes.push({ session: voice.sub, mids: voice.pulls.map(({ mid }) => mid) })
    }
    for (const { voice } of others) {
      const mids = voice.pulls.filter(({ id }) => ids.has(id)).map(({ mid }) => mid)
      if (voice.sub && mids.length) closes.push({ session: voice.sub, mids })
    }
    // Sporene føres som foreldreløse før de fjernes fra vedleggene, så de aldri faller ut av tellingen.
    this.stageVoiceCloses(closes)
    for (const { ws, voice } of members) {
      const a = this.voiceAttachment(ws)
      if (a?.voice?.id === voice.id) {
        ws.serializeAttachment({ ...a, voice: undefined } satisfies Attachment)
        if (reason && ws !== silent) this.send(ws, { type: 'voice-left', reason })
      } else if (this.closingVoice.get(ws)?.id === voice.id) {
        this.closingVoice.delete(ws)
      }
    }
    for (const { ws, a, voice } of others) {
      if (voice.pulls.some(({ id }) => ids.has(id))) {
        ws.serializeAttachment({ ...a, voice: { ...voice, pulls: voice.pulls.filter(({ id }) => !ids.has(id)) } } satisfies Attachment)
      }
    }
    this.broadcastVoice()
    return closes
  }

  private stageVoiceCloses(closes: VoiceClose[]) {
    // Vedlegg og SQL oppdateres uten await, så ingen spor faller ut av tellingen under et kall.
    for (const { session, mids } of closes) {
      for (const mid of mids) this.ctx.storage.sql.exec('INSERT OR IGNORE INTO voice_orphans (session, mid) VALUES (?, ?)', session, mid)
    }
  }

  private rememberVoiceSession(session: string) {
    this.ctx.storage.sql.exec('INSERT OR IGNORE INTO voice_sessions (session, at) VALUES (?, ?)', session, Date.now())
  }

  private async createVoiceSession(sfu: Sfu) {
    const session = await sfu.createSession()
    // Registrer økten og armer oppryddingen før SFU får opprette spor.
    this.rememberVoiceSession(session)
    await this.ensureVoiceAlarm()
    return session
  }

  private async sweepVoiceSessions() {
    const sfu = this.sfu
    if (!sfu) return
    const retained = new Map<string, Set<string>>()
    for (const voice of [...this.voiceSockets().map(({ voice }) => voice), ...this.closingVoice.values()]) {
      retained.set(voice.pub, new Set([voice.mid]))
      if (voice.sub) retained.set(voice.sub, new Set(voice.pulls.map(({ mid }) => mid)))
    }
    const { sql } = this.ctx.storage
    // Eldste forsøk først, så vedvarende feil ikke blokkerer nyere økter.
    const sessions = sql.exec<{ session: string }>(`
      SELECT session FROM voice_sessions
      WHERE session NOT IN (SELECT value FROM json_each(?))
        OR EXISTS (SELECT 1 FROM voice_orphans WHERE voice_orphans.session = voice_sessions.session)
      ORDER BY at, session LIMIT 20
    `, JSON.stringify([...retained.keys()])).toArray()
    for (let i = 0; i < sessions.length; i += 5) {
      await Promise.all(sessions.slice(i, i + 5).map(({ session }) => {
        sql.exec('UPDATE voice_sessions SET at = ? WHERE session = ?', Date.now(), session)
        return this.reconcileVoiceSession(sfu, session, retained.get(session))
      }))
    }
  }

  private async reconcileVoiceSession(sfu: Sfu, session: string, retained?: ReadonlySet<string>) {
    const state = await sfu.getSession(session).catch(() => null)
    const { sql } = this.ctx.storage
    const pending = sql.exec<{ mid: string }>('SELECT mid FROM voice_orphans WHERE session = ?', session).toArray()
    if (!state) {
      // Prøv fortsatt å lukke kjente spor når oppslaget feiler.
      if (pending.length) await this.closeVoiceTracks([{ session, mids: pending.map(({ mid }) => mid) }], false)
      return
    }
    const active = new Set('gone' in state ? [] : state.tracks.filter(({ status }) => status === 'active').map(({ mid }) => mid))
    this.accrueVoice()
    if (!active.size) {
      sql.exec('DELETE FROM voice_orphans WHERE session = ?', session)
      if (!retained) sql.exec('DELETE FROM voice_sessions WHERE session = ?', session)
      return
    }
    const mids = new Set([...active].filter((mid) => !retained?.has(mid)))
    for (const { mid } of pending) {
      if (active.has(mid)) mids.add(mid)
      else sql.exec('DELETE FROM voice_orphans WHERE session = ? AND mid = ?', session, mid)
    }
    if (mids.size) {
      const closes = [{ session, mids: [...mids] }]
      this.stageVoiceCloses(closes)
      await this.closeVoiceTracks(closes, false)
    }
  }

  private async closeVoiceTracks(closes: VoiceClose[], arm = true) {
    const sfu = this.sfu
    if (!sfu || !closes.length) return
    if (arm) await this.ensureVoiceAlarm()
    // Lukk uavhengige økter parallelt innenfor Workers' tilkoblingsgrense.
    for (let i = 0; i < closes.length; i += 5) {
      await Promise.all(closes.slice(i, i + 5).map(async ({ session, mids }) => {
        const closed = await sfu.close(session, mids).catch(() => [])
        if (!closed.length) return
        this.accrueVoice()
        for (const mid of closed) this.ctx.storage.sql.exec('DELETE FROM voice_orphans WHERE session = ? AND mid = ?', session, mid)
      }))
    }
  }

  private addSnapshot(ws: WebSocket, input: unknown) {
    const page = cleanSnapshot(input)
    if (!page) return this.send(ws, { type: 'error', reason: JSON.stringify(input ?? '').length > MAX_FRAME - 2_000 ? 'too-big' : 'invalid' })
    const a = ws.deserializeAttachment() as Attachment
    const now = Date.now()
    const snaps = within(a.snaps ?? [], now, SNAP_WINDOW_MS)
    const ip = within(this.byIp.get(a.ip) ?? [], now, IP_WINDOW_MS)
    if (snaps.length >= SNAP_LIMIT || ip.length >= IP_LIMIT) return this.send(ws, { type: 'error', reason: 'limit' })

    const { sql } = this.ctx.storage
    const snapId = sql.exec<{ id: number }>('INSERT INTO snapshots (json, at) VALUES (?, ?) RETURNING id', JSON.stringify(page), now).one().id
    sql.exec('DELETE FROM snapshots WHERE id <= ?', snapId - MAX_SNAPSHOTS)
    const text = 'delte en notatside'
    const id = sql
      .exec<{ id: number }>('INSERT INTO messages (name, text, at, src, snap_id, snap_title) VALUES (?, ?, ?, ?, ?, ?) RETURNING id', a.name, text, now, a.from ?? null, snapId, page.title)
      .one().id
    sql.exec('DELETE FROM messages WHERE id <= ?', id - MAX_ROWS)
    ws.serializeAttachment({ ...a, snaps: [...snaps, now] } satisfies Attachment)
    this.byIp.set(a.ip, [...ip, now])
    this.broadcast({ type: 'msg', message: { id, name: a.name, text, at: now, ...(a.from && { from: a.from }), snap: { id: snapId, title: page.title } } })
  }

  private userRow(key: string) {
    return this.ctx.storage.sql.exec<UserRow>('SELECT key, name, changed_at FROM users WHERE key = ?', key).toArray()[0] ?? null
  }

  /**
   * Brukernavnet til den som kobler til. Logget inn: kontoens navn. Har kontoen ikke noe navn ennå, tar den med seg
   * navnet fra enheten; har den det, slettes enhetens navn så det blir ledig.
   */
  private claimUser(seed: string, konto: string | null): { key: string; row: UserRow | null } {
    const { sql } = this.ctx.storage
    const device = `s:${seed}`
    let key = device
    if (konto) {
      key = `k:${konto}`
      const own = this.userRow(key)
      if (own) sql.exec('DELETE FROM users WHERE key = ?', device)
      else sql.exec('UPDATE users SET key = ? WHERE key = ?', key, device)
    }
    sql.exec('UPDATE users SET seen_at = ? WHERE key = ?', Date.now(), key)
    return { key, row: this.userRow(key) }
  }

  private me(row: UserRow | null, seed: string): Me {
    if (!row) return { name: nameFromSeed(seed), username: null, nextChange: null }
    const next = row.changed_at + NAME_CHANGE_MS
    return { name: row.name, username: row.name, nextChange: next > Date.now() ? next : null }
  }

  /** Brukernavnene, de som var innom sist først. */
  private users() {
    return this.ctx.storage.sql
      .exec<{ name: string }>('SELECT name FROM users ORDER BY seen_at DESC LIMIT ?', MAX_USERS)
      .toArray()
      .map((r) => r.name)
  }

  /** Setter eller bytter brukernavnet. Ledig, gyldig, og maks ett bytte per NAME_CHANGE_MS. */
  private setName(ws: WebSocket, input: unknown) {
    const a = ws.deserializeAttachment() as Attachment
    const now = Date.now()
    const tries = within(a.names ?? [], now, NAME_WINDOW_MS)
    if (tries.length >= NAME_LIMIT) return this.send(ws, { type: 'name-error', reason: 'name-limit' })
    ws.serializeAttachment({ ...a, names: [...tries, now] } satisfies Attachment)

    const checked = checkUsername(input)
    if (!checked.ok) return this.send(ws, { type: 'name-error', reason: checked.reason })
    const { name } = checked
    const { sql } = this.ctx.storage
    const row = this.userRow(a.key)
    if (row?.name === name) return this.send(ws, { type: 'me', ...this.me(row, '') })
    if (row && now - row.changed_at < NAME_CHANGE_MS) return this.send(ws, { type: 'name-error', reason: 'name-wait', until: row.changed_at + NAME_CHANGE_MS })
    sql.exec('DELETE FROM users WHERE seen_at < ?', now - FORGET_MS)
    const owner = sql.exec<{ key: string }>('SELECT key FROM users WHERE lower = ?', name.toLowerCase()).toArray()[0]
    if (owner && owner.key !== a.key) return this.send(ws, { type: 'name-error', reason: 'name-taken' })

    if (row) sql.exec('UPDATE users SET name = ?, lower = ?, changed_at = ?, seen_at = ? WHERE key = ?', name, name.toLowerCase(), now, now, a.key)
    else sql.exec('INSERT INTO users (key, name, lower, changed_at, seen_at) VALUES (?, ?, ?, ?, ?)', a.key, name, name.toLowerCase(), now, now)

    // Alle fanene og enhetene med samme nøkkel får det nye navnet.
    const me = this.me(this.userRow(a.key), '')
    let inVoice = false
    for (const other of this.ctx.getWebSockets()) {
      const o = other.deserializeAttachment() as Attachment | null
      if (o?.key !== a.key) continue
      other.serializeAttachment({ ...o, name } satisfies Attachment)
      inVoice ||= !!o.voice
      this.send(other, { type: 'me', ...me })
    }
    this.broadcast({ type: 'users', users: this.users() })
    this.broadcast({ type: 'online', ...this.presence() })
    if (inVoice) this.broadcastVoice()
  }

  /** Spør Pilsbot om å svare på chatten. Ett kall om gangen og BOT_LIMIT per person; budsjettet passer run() på. */
  private async askBot(ws: WebSocket) {
    if (this.botBusy) return this.send(ws, { type: 'error', reason: 'bot-busy' })
    const a = ws.deserializeAttachment() as Attachment
    const now = Date.now()
    const asks = within(a.asks ?? [], now, BOT_WINDOW_MS)
    const ipAsks = within(this.asksByIp.get(a.ip) ?? [], now, BOT_WINDOW_MS)
    if (asks.length >= BOT_LIMIT || ipAsks.length >= 2 * BOT_LIMIT) return this.send(ws, { type: 'error', reason: 'bot-limit' })
    ws.serializeAttachment({ ...a, asks: [...asks, now] } satisfies Attachment)
    this.asksByIp.set(a.ip, [...ipAsks, now])

    this.botBusy = true
    try {
      const r = await run(buildMessages(this.history().slice(-CONTEXT_MESSAGES)), MAX_OUTPUT_TOKENS)
      if (!r.ok) return this.send(ws, { type: 'error', reason: r.reason === 'empty' ? 'bot-empty' : 'bot-error' })
      const text = replyText(r.res)
      if (!text) return this.send(ws, { type: 'error', reason: 'bot-error' })
      const at = Date.now()
      const { sql } = this.ctx.storage
      const id = sql.exec<{ id: number }>('INSERT INTO messages (name, text, at) VALUES (?, ?, ?) RETURNING id', BOT_NAME, text, at).one().id
      sql.exec('DELETE FROM messages WHERE id <= ?', id - MAX_ROWS)
      this.broadcast({ type: 'msg', message: { id, name: BOT_NAME, text, at } })
    } finally {
      this.botBusy = false
    }
  }

  private getSnapshot(ws: WebSocket, id: unknown) {
    if (typeof id !== 'number' || !Number.isInteger(id)) return this.send(ws, { type: 'error', reason: 'invalid' })
    const row = this.ctx.storage.sql.exec<{ json: string }>('SELECT json FROM snapshots WHERE id = ?', id).toArray()[0]
    this.send(ws, { type: 'snapshot', id, page: row ? JSON.parse(row.json) : null })
  }

  /** De siste meldingene, eldste først. */
  private history(): ChatMessage[] {
    return this.ctx.storage.sql
      .exec<Row>('SELECT id, name, text, at, src, snap_id, snap_title, gif FROM messages ORDER BY id DESC LIMIT ?', HISTORY)
      .toArray()
      .reverse()
      .map((r) => {
        const gif = r.gif ? cleanGif(JSON.parse(r.gif)) : null
        return {
          id: r.id,
          name: r.name,
          text: r.text,
          at: r.at,
          ...(r.src && { from: r.src }),
          ...(r.snap_id != null && { snap: { id: r.snap_id, title: r.snap_title ?? 'Uten tittel' } }),
          ...(gif && { gif }),
        }
      })
  }

  /** Hvem som er koblet til, og fra hvilke fag. Samme navn i flere faner teller én gang. Bare navn og fagkode, aldri IP. */
  private presence(closing?: WebSocket): { online: number; people: Person[] } {
    const byName = new Map<string, Set<string>>()
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === closing) continue
      const a = ws.deserializeAttachment() as Attachment
      const from = byName.get(a.name) ?? new Set<string>()
      if (a.from) from.add(a.from)
      byName.set(a.name, from)
    }
    const people = [...byName].map(([name, from]) => ({ name, from: [...from].sort() })).sort((a, b) => a.name.localeCompare(b.name, 'nb'))
    return { online: people.length, people }
  }

  private send(ws: WebSocket, event: ServerEvent) {
    try {
      ws.send(JSON.stringify(event))
    } catch {}
  }

  private broadcast(event: ServerEvent, except?: WebSocket) {
    const data = JSON.stringify(event)
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except || (event.type === 'voice' && (ws.readyState !== WebSocket.OPEN || this.closedVoice.has(ws)))) continue
      try {
        ws.send(data)
      } catch {}
    }
  }
}
