// Ett felles døgnbudsjett for Workers AI (model.ts). Et Durable Object med navnet 'alle', så alle kall går gjennom samme
// teller. Opprettes av migreringen i wrangler.jsonc ved deploy.
//
// `run` er den eneste veien til env.AI: den reserverer det verst tenkelige forbruket, kaller modellen og fører det
// faktiske forbruket. Et kall som feiler, beholder reservasjonen, så feil teller aldri for lite.
import { DurableObject, env } from 'cloudflare:workers'
import { DAILY_NEURONS, MODEL, estimateNeurons, neuronsFromUsage, utcDay, type Message } from './model'

export type Limit = { key: string; max: number; windowMs: number }
type Reserve = { ok: true; day: string } | { ok: false; reason: 'empty' | 'limit' }
export type RunResult = { ok: true; res: unknown } | { ok: false; reason: 'empty' | 'limit' | 'error' }

export class AiBudget extends DurableObject {
  /** Kall per nøkkel (f.eks. hash av IP) i minnet. Nullstilles når objektet sover, og det er greit. */
  private hits = new Map<string, number[]>()

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS usage (day TEXT PRIMARY KEY, neurons REAL NOT NULL)')
  }

  reserve(neurons: number, limit?: Limit): Reserve {
    const now = Date.now()
    const day = utcDay(now)
    if (limit) {
      const hits = (this.hits.get(limit.key) ?? []).filter((t) => now - t < limit.windowMs)
      if (hits.length >= limit.max) return { ok: false, reason: 'limit' }
      this.hits.set(limit.key, [...hits, now])
    }
    if (this.used(day) + neurons > DAILY_NEURONS) return { ok: false, reason: 'empty' }
    this.add(day, neurons)
    return { ok: true, day }
  }

  /** Bytter anslaget ut med det faktiske forbruket. */
  settle(day: string, delta: number) {
    this.add(day, delta)
  }

  used(day = utcDay(Date.now())) {
    return this.ctx.storage.sql.exec<{ neurons: number }>('SELECT neurons FROM usage WHERE day = ?', day).toArray()[0]?.neurons ?? 0
  }

  private add(day: string, neurons: number) {
    const { sql } = this.ctx.storage
    sql.exec('INSERT INTO usage (day, neurons) VALUES (?, ?) ON CONFLICT(day) DO UPDATE SET neurons = neurons + excluded.neurons', day, neurons)
    sql.exec('DELETE FROM usage WHERE day < ?', utcDay(Date.now() - 30 * 86_400_000))
  }
}

/** Kaller modellen innenfor budsjettet. Bruk denne, aldri env.AI direkte. */
export async function run(messages: Message[], maxOutputTokens: number, limit?: Limit): Promise<RunResult> {
  const budget = env.AI_BUDGET.getByName('alle')
  const estimate = estimateNeurons(messages, maxOutputTokens)
  const r = await budget.reserve(estimate, limit)
  if (!r.ok) return r
  try {
    const call = env.AI.run as (model: string, inputs: object) => Promise<unknown>
    const res = await call.call(env.AI, MODEL, { messages, max_tokens: maxOutputTokens, temperature: 0.2, chat_template_kwargs: { enable_thinking: false } })
    const actual = neuronsFromUsage(res)
    if (actual !== null) await budget.settle(r.day, actual - estimate)
    return { ok: true, res }
  } catch (err) {
    console.error('ai', err)
    return { ok: false, reason: 'error' }
  }
}

/** Kort, stabil hash av en IP, så den aldri lagres i klartekst. */
export const ipKey = (ip: string) => {
  let h = 0x811c9dc5
  for (let i = 0; i < ip.length; i++) h = Math.imul(h ^ ip.charCodeAt(i), 0x01000193)
  return (h >>> 0).toString(36)
}
