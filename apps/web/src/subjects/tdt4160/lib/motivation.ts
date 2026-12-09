// Motivasjon etter tre feil på rad i eksamensøvingen. Leser hendelsesloggen (store.log), så ingen komponent trenger å
// melde fra selv. Visningen er components/Motivation.tsx.
//
// Feil: flervalg som er sjekket feil ('choice'), en drill som er feil ('drill') og «Kan ikke» på en eksamensoppgave
// ('problem' med nivå 0). Alt annet som er sjekket eller vurdert, bryter rekka. Å fjerne en vurdering teller ikke.

export const WRONG_IN_A_ROW = 3
/** Popupen kommer høyst én gang i timen, så den ikke maser. */
export const COOLDOWN_MS = 60 * 60_000
/** De tre feilene må ligge innenfor dette vinduet. */
export const WINDOW_MS = 30 * 60_000

export type AnswerEvent = { type: string; ok?: boolean; level?: number | null; updatedAt: number }

/** true for riktig, false for feil og undefined for hendelser som ikke er et svar. */
export function verdict(e: AnswerEvent): boolean | undefined {
  if (e.type === 'choice' || e.type === 'drill') return typeof e.ok === 'boolean' ? e.ok : undefined
  if (e.type === 'problem') return typeof e.level === 'number' ? e.level !== 0 : undefined
  return undefined
}

/**
 * Skal popupen vises nå? De siste tre svarene er feil, alle innenfor WINDOW_MS, det siste etter `since` (da siden ble
 * åpnet, så gamle feil ikke gir popup ved innlasting), og det har gått minst COOLDOWN_MS siden sist.
 */
export function shouldShow(events: readonly AnswerEvent[], { now, since, lastShown }: { now: number; since: number; lastShown: number }) {
  if (now - lastShown < COOLDOWN_MS) return false
  const answers = events
    .filter((e) => verdict(e) !== undefined)
    .sort((a, b) => a.updatedAt - b.updatedAt)
    .slice(-WRONG_IN_A_ROW)
  if (answers.length < WRONG_IN_A_ROW || answers.some((e) => verdict(e) !== false)) return false
  return answers[0].updatedAt >= now - WINDOW_MS && answers[answers.length - 1].updatedAt >= since
}
