// Ett chatterom for alle fag (navnet 'alle'). Hver melding husker faget den ble sendt fra, som src/server.ts setter.
// Rommet er et Durable Object med SQLite og WebSockets (hibernation, så tilkoblinger som venter koster ingenting).
// Opprettes av migreringen i wrangler.jsonc ved deploy.
//
// Lagrer navn, fag, tekst og tidspunkt for de siste MAX_ROWS meldingene, og de siste MAX_SNAPSHOTS delte notatsidene.
// IP-en brukes bare til å bremse spam: den ligger som en hash i minnet og på tilkoblingen, og skrives aldri til lageret.
//
// Pilsbot (pilsbot.ts) svarer når en melding inneholder @pilsbot. Forbruket per UTC-døgn ligger i tabellen bot_usage, og
// boten stopper når DAILY_NEURONS er nådd. Det er bare ett rom, så taket gjelder hele appen.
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
  cleanSnapshot,
  cleanText,
  nameFromSeed,
  within,
  type ChatMessage,
  type ClientEvent,
  type ServerEvent,
} from './rules'
import {
  BOT_LIMIT,
  BOT_NAME,
  BOT_WINDOW_MS,
  CONTEXT_MESSAGES,
  DAILY_NEURONS,
  MAX_OUTPUT_TOKENS,
  MODEL,
  buildMessages,
  estimateNeurons,
  mentionsBot,
  neuronsFromUsage,
  replyText,
  utcDay,
} from './pilsbot'

type Attachment = { name: string; ip: string; from?: string; sent: number[]; snaps?: number[]; asks?: number[]; last?: string }
type Row = { id: number; name: string; text: string; at: number; src: string | null; snap_id: number | null; snap_title: string | null }

const ipKey = (ip: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < ip.length; i++) h = Math.imul(h ^ ip.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

export class ChatRoom extends DurableObject {
  private byIp = new Map<string, number[]>()
  private asksByIp = new Map<string, number[]>()
  private botBusy = false

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    const { sql } = ctx.storage
    sql.exec('CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)')
    // Delte notatsider (snapshots). Kolonnene kom etter at tabellen fantes, så de legges til hvis de mangler.
    const cols = sql.exec<{ name: string }>('PRAGMA table_info(messages)').toArray().map((c) => c.name)
    if (!cols.includes('snap_id')) sql.exec('ALTER TABLE messages ADD COLUMN snap_id INTEGER')
    if (!cols.includes('snap_title')) sql.exec('ALTER TABLE messages ADD COLUMN snap_title TEXT')
    if (!cols.includes('src')) sql.exec('ALTER TABLE messages ADD COLUMN src TEXT')
    sql.exec('CREATE TABLE IF NOT EXISTS snapshots (id INTEGER PRIMARY KEY AUTOINCREMENT, json TEXT NOT NULL, at INTEGER NOT NULL)')
    sql.exec('CREATE TABLE IF NOT EXISTS bot_usage (day TEXT PRIMARY KEY, neurons REAL NOT NULL)')
    // Svarer på ping uten å vekke objektet.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  async fetch(request: Request) {
    if (request.headers.get('upgrade') !== 'websocket') return new Response('Forventet WebSocket', { status: 426 })
    const params = new URL(request.url).searchParams
    const seed = params.get('id') ?? ''
    const fra = params.get('fra') ?? ''
    if (!SEED_PATTERN.test(seed)) return new Response('Ugyldig id', { status: 400 })

    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    const name = nameFromSeed(seed)
    const from = SUBJECT_PATTERN.test(fra) ? fra : undefined
    server.serializeAttachment({ name, ip: ipKey(request.headers.get('cf-connecting-ip') ?? 'ukjent'), from, sent: [] } satisfies Attachment)
    this.send(server, { type: 'hello', name, messages: this.history(), online: this.online() })
    this.broadcast({ type: 'online', online: this.online() })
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
    if (event?.type === 'get-snapshot') return this.getSnapshot(ws, event.id)
    if (event?.type === 'snapshot') return this.addSnapshot(ws, event.page)
    if (event?.type !== 'send') return
    const text = cleanText(event.text)
    if (!text) return this.send(ws, { type: 'error', reason: 'invalid' })

    const a = ws.deserializeAttachment() as Attachment
    const now = Date.now()
    const sent = within(a.sent, now, BURST_WINDOW_MS)
    const ip = within(this.byIp.get(a.ip) ?? [], now, IP_WINDOW_MS)
    if (sent.length >= BURST || ip.length >= IP_LIMIT) return this.send(ws, { type: 'error', reason: 'limit' })
    if (a.last === text) return this.send(ws, { type: 'error', reason: 'duplicate' })

    const { sql } = this.ctx.storage
    const id = sql.exec<{ id: number }>('INSERT INTO messages (name, text, at, src) VALUES (?, ?, ?, ?) RETURNING id', a.name, text, now, a.from ?? null).one().id
    sql.exec('DELETE FROM messages WHERE id <= ?', id - MAX_ROWS)
    ws.serializeAttachment({ ...a, sent: [...sent, now], last: text } satisfies Attachment)
    this.byIp.set(a.ip, [...ip, now])
    this.broadcast({ type: 'msg', message: { id, name: a.name, text, at: now, ...(a.from && { from: a.from }) } })
    if (mentionsBot(text)) await this.askBot(ws)
  }

  async webSocketClose(ws: WebSocket) {
    this.broadcast({ type: 'online', online: this.online(ws) }, ws)
  }

  async webSocketError(ws: WebSocket) {
    this.broadcast({ type: 'online', online: this.online(ws) }, ws)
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

  /**
   * Spør Pilsbot om å svare på chatten. Sperren: ett kall om gangen, BOT_LIMIT per person, og aldri over DAILY_NEURONS
   * per UTC-døgn. Det verst tenkelige forbruket føres før kallet, og byttes med det faktiske etterpå.
   */
  private async askBot(ws: WebSocket) {
    if (this.botBusy) return this.send(ws, { type: 'error', reason: 'bot-busy' })
    const a = ws.deserializeAttachment() as Attachment
    const now = Date.now()
    const asks = within(a.asks ?? [], now, BOT_WINDOW_MS)
    const ipAsks = within(this.asksByIp.get(a.ip) ?? [], now, BOT_WINDOW_MS)
    if (asks.length >= BOT_LIMIT || ipAsks.length >= 2 * BOT_LIMIT) return this.send(ws, { type: 'error', reason: 'bot-limit' })

    const messages = buildMessages(this.history().slice(-CONTEXT_MESSAGES))
    const estimate = estimateNeurons(messages)
    const day = utcDay(now)
    if (this.botUsed(day) + estimate > DAILY_NEURONS) return this.send(ws, { type: 'error', reason: 'bot-empty' })

    ws.serializeAttachment({ ...a, asks: [...asks, now] } satisfies Attachment)
    this.asksByIp.set(a.ip, [...ipAsks, now])
    this.addBotUsage(day, estimate)
    this.botBusy = true
    try {
      const run = this.env.AI.run as (model: string, inputs: object) => Promise<unknown>
      const res = await run.call(this.env.AI, MODEL, { messages, max_tokens: MAX_OUTPUT_TOKENS, chat_template_kwargs: { enable_thinking: false } })
      const actual = neuronsFromUsage(res)
      if (actual !== null) this.addBotUsage(day, actual - estimate)
      const text = replyText(res)
      if (!text) return this.send(ws, { type: 'error', reason: 'bot-error' })
      const at = Date.now()
      const { sql } = this.ctx.storage
      const id = sql.exec<{ id: number }>('INSERT INTO messages (name, text, at) VALUES (?, ?, ?) RETURNING id', BOT_NAME, text, at).one().id
      sql.exec('DELETE FROM messages WHERE id <= ?', id - MAX_ROWS)
      this.broadcast({ type: 'msg', message: { id, name: BOT_NAME, text, at } })
    } catch (err) {
      console.error('pilsbot', err)
      this.send(ws, { type: 'error', reason: 'bot-error' })
    } finally {
      this.botBusy = false
    }
  }

  private botUsed(day: string) {
    return this.ctx.storage.sql.exec<{ neurons: number }>('SELECT neurons FROM bot_usage WHERE day = ?', day).toArray()[0]?.neurons ?? 0
  }

  private addBotUsage(day: string, neurons: number) {
    const { sql } = this.ctx.storage
    sql.exec('INSERT INTO bot_usage (day, neurons) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET neurons = neurons + excluded.neurons', day, neurons)
    sql.exec('DELETE FROM bot_usage WHERE day < ?', utcDay(Date.now() - 7 * 86_400_000))
  }

  private getSnapshot(ws: WebSocket, id: unknown) {
    if (typeof id !== 'number' || !Number.isInteger(id)) return this.send(ws, { type: 'error', reason: 'invalid' })
    const row = this.ctx.storage.sql.exec<{ json: string }>('SELECT json FROM snapshots WHERE id = ?', id).toArray()[0]
    this.send(ws, { type: 'snapshot', id, page: row ? JSON.parse(row.json) : null })
  }

  /** De siste meldingene, eldste først. */
  private history(): ChatMessage[] {
    return this.ctx.storage.sql
      .exec<Row>('SELECT id, name, text, at, src, snap_id, snap_title FROM messages ORDER BY id DESC LIMIT ?', HISTORY)
      .toArray()
      .reverse()
      .map((r) => ({ id: r.id, name: r.name, text: r.text, at: r.at, ...(r.src && { from: r.src }), ...(r.snap_id != null && { snap: { id: r.snap_id, title: r.snap_title ?? 'Uten tittel' } }) }))
  }

  /** Antall forskjellige navn som er koblet til (samme person i to faner teller én gang). */
  private online(closing?: WebSocket) {
    const names = new Set<string>()
    for (const ws of this.ctx.getWebSockets()) if (ws !== closing) names.add((ws.deserializeAttachment() as Attachment).name)
    return names.size
  }

  private send(ws: WebSocket, event: ServerEvent) {
    try {
      ws.send(JSON.stringify(event))
    } catch {}
  }

  private broadcast(event: ServerEvent, except?: WebSocket) {
    const data = JSON.stringify(event)
    for (const ws of this.ctx.getWebSockets()) {
      if (ws === except) continue
      try {
        ws.send(data)
      } catch {}
    }
  }
}
