// Lageret for tilbakemeldinger: ett Durable Object med SQLite. Opprettes av migreringen i wrangler.jsonc ved deploy.
// Lagrer bare teksten og tidspunktet. IP-en brukes til å bremse spam, ligger bare i minnet og skrives aldri.
import { DurableObject } from 'cloudflare:workers'
import { NOTIFY_PER_DAY, notifyOwner } from './notify'
import { LIMIT, MAX_ROWS, recent, type AddResult, type FeedbackItem } from './rules'

export class Feedback extends DurableObject {
  private sent = new Map<string, number[]>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY AUTOINCREMENT, text TEXT NOT NULL, created_at INTEGER NOT NULL)')
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS notified (day TEXT PRIMARY KEY, count INTEGER NOT NULL)')
  }

  async add(text: string, sender: string, site: string | null = null): Promise<AddResult> {
    const now = Date.now()
    for (const [key, times] of this.sent) {
      const left = recent(times, now)
      if (left.length) this.sent.set(key, left)
      else this.sent.delete(key)
    }
    const times = this.sent.get(sender) ?? []
    if (times.length >= LIMIT) return 'limit'
    const { sql } = this.ctx.storage
    sql.exec('INSERT INTO feedback (text, created_at) VALUES (?, ?)', text, now)
    sql.exec('DELETE FROM feedback WHERE id <= (SELECT MAX(id) FROM feedback) - ?', MAX_ROWS)
    this.sent.set(sender, [...times, now])
    if (this.mayNotify(now)) await notifyOwner(text, site)
    return 'ok'
  }

  /** Teller varselet for i dag og sier om det er plass til det. */
  private mayNotify(now: number) {
    const day = new Date(now).toISOString().slice(0, 10)
    const { sql } = this.ctx.storage
    const count = sql.exec<{ count: number }>('SELECT count FROM notified WHERE day = ?', day).toArray()[0]?.count ?? 0
    if (count >= NOTIFY_PER_DAY) return false
    sql.exec('INSERT INTO notified (day, count) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET count = count + 1', day)
    sql.exec('DELETE FROM notified WHERE day < ?', new Date(now - 7 * 86_400_000).toISOString().slice(0, 10))
    return true
  }

  /** Nyeste først. */
  list(): FeedbackItem[] {
    return this.ctx.storage.sql
      .exec<{ id: number; text: string; created_at: number }>('SELECT id, text, created_at FROM feedback ORDER BY id DESC')
      .toArray()
      .map((r) => ({ id: r.id, text: r.text, createdAt: r.created_at }))
  }
}
