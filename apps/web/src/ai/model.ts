// Modellen og prisene for alt som bruker Workers AI (Pilsbot og LaTeX-formatering). Ren kode, så tester kan bruke den.
//
// Kostnad: Cloudflare gir 10 000 gratis neurons per døgn (nullstilles 00:00 UTC). Kontoen er på Workers Paid, og der
// faktureres alt over det uten noe tak. Derfor deler alle AI-funksjonene ett døgnbudsjett (DAILY_NEURONS) i AiBudget
// (budget.ts), godt under gratiskvoten. Før hvert kall reserveres det verst tenkelige forbruket, og etterpå byttes det ut
// med det faktiske hvis svaret sier hvor mange tokens som gikk med.

/** Billig modell som er god på norsk. Prisene står på developers.cloudflare.com/workers-ai/platform/pricing. */
export const MODEL = '@cf/google/gemma-4-26b-a4b-it'
const NEURONS_IN = 9091 / 1_000_000
const NEURONS_OUT = 27273 / 1_000_000

/** Taket per døgn for hele appen. Gratiskvoten er 10 000; resten er margin for `PILSBOT_DEV=1 bun run dev` og feil i anslaget. */
export const DAILY_NEURONS = 5_000

export type Message = { role: 'system' | 'user' | 'assistant'; content: string }

/** Verst tenkelige forbruk: regner ett token per to tegn (norsk ligger nærmere tre til fire) og fullt svar. */
export function estimateNeurons(messages: { content: string }[], maxOutputTokens: number) {
  const chars = messages.reduce((n, m) => n + m.content.length, 0)
  return Math.ceil(chars / 2) * NEURONS_IN + maxOutputTokens * NEURONS_OUT
}

type Usage = { prompt_tokens?: number; completion_tokens?: number; input_tokens?: number; output_tokens?: number }

/** Faktisk forbruk fra svaret, eller null hvis svaret ikke sier det. */
export function neuronsFromUsage(res: unknown): number | null {
  const u = (res as { usage?: Usage } | null)?.usage
  if (!u) return null
  const input = u.prompt_tokens ?? u.input_tokens
  const output = u.completion_tokens ?? u.output_tokens
  if (typeof input !== 'number' || typeof output !== 'number') return null
  return input * NEURONS_IN + output * NEURONS_OUT
}

/** Teksten i svaret. Workers AI svarer enten som OpenAI (choices) eller med `response`. */
export function outputText(res: unknown): string | null {
  const r = res as { response?: unknown; choices?: { message?: { content?: unknown } }[] } | null
  const raw = typeof r?.response === 'string' ? r.response : r?.choices?.[0]?.message?.content
  return typeof raw === 'string' ? raw : null
}

/** Døgnet Cloudflare teller gratiskvoten i (UTC). */
export const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10)
