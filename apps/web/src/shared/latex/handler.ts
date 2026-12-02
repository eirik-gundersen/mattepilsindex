// POST /api/latex { text } → { text } eller { error }. Kalles fra knappen «Formater i LaTeX» (client.ts).
// Bare på serveren: bruker AI-budsjettet (src/ai/budget.ts).
import { ipKey, run } from '#/ai/budget'
import { outputText } from '#/ai/model'
import { LATEX_LIMIT, LATEX_WINDOW_MS, MAX_LATEX_INPUT, buildLatexMessages, cleanLatex, isFaithful, latexMaxTokens, type LatexResponse } from './prompt'

/** Bare våre egne sider, så andre ikke bruker budsjettet som et gratis API fra nettleseren. */
const OWN_ORIGIN = /^https?:\/\/([a-z0-9-]+\.)*(mattepils\.no|localhost(:\d+)?|[a-z0-9-]+\.workers\.dev)$/i

const json = (body: LatexResponse, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

export async function latexHandler(request: Request): Promise<Response> {
  if (request.method !== 'POST') return new Response('Bruk POST', { status: 405 })
  if (!OWN_ORIGIN.test(request.headers.get('origin') ?? '')) return new Response('Ukjent opprinnelse', { status: 403 })
  let text: unknown
  try {
    text = ((await request.json()) as { text?: unknown }).text
  } catch {
    return json({ error: 'error' }, 400)
  }
  if (typeof text !== 'string' || !text.trim()) return json({ error: 'error' }, 400)
  if (text.length > MAX_LATEX_INPUT) return json({ error: 'too-long' }, 413)

  const ip = request.headers.get('cf-connecting-ip') ?? 'ukjent'
  const r = await run(buildLatexMessages(text), latexMaxTokens(text), { key: `latex:${ipKey(ip)}`, max: LATEX_LIMIT, windowMs: LATEX_WINDOW_MS })
  if (!r.ok) return json({ error: r.reason }, r.reason === 'limit' ? 429 : r.reason === 'empty' ? 503 : 502)
  const raw = outputText(r.res)
  const out = raw === null ? '' : cleanLatex(raw)
  if (!isFaithful(text, out)) return json({ error: 'unfaithful' }, 502)
  return json({ text: out })
}
