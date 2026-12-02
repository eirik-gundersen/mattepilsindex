// Ett chatterom per fag: et Durable Object med SQLite og WebSockets (hibernation, så tilkoblinger som venter koster
// ingenting). Opprettes av migreringen i wrangler.jsonc ved deploy.
//
// Lagrer navn, tekst og tidspunkt for de siste MAX_ROWS meldingene. IP-en brukes bare til å bremse spam: den ligger som en
// hash i minnet og på tilkoblingen, og skrives aldri til lageret.
import { DurableObject } from 'cloudflare:workers'
import {
  BURST,
  BURST_WINDOW_MS,
  HISTORY,
  IP_LIMIT,
  IP_WINDOW_MS,
  MAX_ROWS,
  SEED_PATTERN,
  cleanText,
  nameFromSeed,
  within,
  type ChatMessage,
  type ClientEvent,
  type ServerEvent,
} from './rules'

type Attachment = { name: string; ip: string; sent: number[]; last?: string }

const ipKey = (ip: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < ip.length; i++) h = Math.imul(h ^ ip.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}

export class ChatRoom extends DurableObject {
  private byIp = new Map<string, number[]>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, text TEXT NOT NULL, at INTEGER NOT NULL)',
    )
    // Svarer på ping uten å vekke objektet.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  async fetch(request: Request) {
    if (request.headers.get('upgrade') !== 'websocket') return new Response('Forventet WebSocket', { status: 426 })
    const seed = new URL(request.url).searchParams.get('id') ?? ''
    if (!SEED_PATTERN.test(seed)) return new Response('Ugyldig id', { status: 400 })

    const { 0: client, 1: server } = new WebSocketPair()
    this.ctx.acceptWebSocket(server)
    const name = nameFromSeed(seed)
    server.serializeAttachment({ name, ip: ipKey(request.headers.get('cf-connecting-ip') ?? 'ukjent'), sent: [] } satisfies Attachment)
    this.send(server, { type: 'hello', name, messages: this.history(), online: this.online() })
    this.broadcast({ type: 'online', online: this.online() })
    return new Response(null, { status: 101, webSocket: client })
  }

  async webSocketMessage(ws: WebSocket, data: string | ArrayBuffer) {
    if (typeof data !== 'string' || data.length > 4000) return this.send(ws, { type: 'error', reason: 'invalid' })
    let event: ClientEvent
    try {
      event = JSON.parse(data)
    } catch {
      return this.send(ws, { type: 'error', reason: 'invalid' })
    }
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
    const id = sql.exec<{ id: number }>('INSERT INTO messages (name, text, at) VALUES (?, ?, ?) RETURNING id', a.name, text, now).one().id
    sql.exec('DELETE FROM messages WHERE id <= ?', id - MAX_ROWS)
    ws.serializeAttachment({ ...a, sent: [...sent, now], last: text } satisfies Attachment)
    this.byIp.set(a.ip, [...ip, now])
    this.broadcast({ type: 'msg', message: { id, name: a.name, text, at: now } })
  }

  async webSocketClose(ws: WebSocket) {
    this.broadcast({ type: 'online', online: this.online(ws) }, ws)
  }

  async webSocketError(ws: WebSocket) {
    this.broadcast({ type: 'online', online: this.online(ws) }, ws)
  }

  /** De siste meldingene, eldste først. */
  private history(): ChatMessage[] {
    return this.ctx.storage.sql
      .exec<ChatMessage>('SELECT id, name, text, at FROM messages ORDER BY id DESC LIMIT ?', HISTORY)
      .toArray()
      .reverse()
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
