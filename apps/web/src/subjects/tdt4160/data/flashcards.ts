// Flashkort laget av innholdet som allerede står på sidene: kontrollspørsmål, formler, fallgruver
// og oppgavetyper. Kortene arver innholdet, så rettelser i temaene slår gjennom her også.
import { taskTypes } from './tasktypes'
import { topics } from './topics'
import type { TopicId } from './types'

export type DeckId = 'sporsmal' | 'formler' | 'fallgruver' | 'oppgavetyper'

export type Flashcard = {
  /** Stabil nøkkel, f.eks. 'q:3.lw-kontroll'. Endres aldri. */
  id: string
  deck: DeckId
  topic: TopicId
  /** Md. Det som står foran på kortet. */
  front: string
  /** Md. Det som står bak. */
  back: string
  /** Kontrollspørsmål deler egenvurdering med temasiden (`questions`-samlingen). */
  question?: { topic: TopicId; id: string }
}

export const decks: { id: DeckId; name: string; about: string }[] = [
  { id: 'sporsmal', name: 'Kontrollspørsmål', about: 'Spørsmål og svar fra temaene.' },
  { id: 'formler', name: 'Formler', about: 'Navnet på formelen foran, selve formelen bak.' },
  { id: 'fallgruver', name: 'Fallgruver', about: 'De vanlige feilene i hvert tema.' },
  { id: 'oppgavetyper', name: 'Oppgavetyper', about: 'Hva oppgaven ber om, og hvordan du løser den.' },
]

/** Kort nok til å brukes i en id, og likt hver gang navnet er likt. */
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9æøå]+/g, '-')
    .replace(/^-+|-+$/g, '')

const questionCards: Flashcard[] = topics.flatMap((t) =>
  t.questions.map((q) => ({
    id: `q:${t.id}:${q.id}`,
    deck: 'sporsmal' as const,
    topic: t.id,
    front: q.q,
    back: q.a,
    question: { topic: t.id, id: q.id },
  })),
)

const formulaCards: Flashcard[] = topics.flatMap((t) => {
  const seen = new Map<string, number>()
  return t.formulas.map((f) => {
    const base = `f:${t.id}:${slug(f.name) || 'formel'}`
    const n = (seen.get(base) ?? 0) + 1
    seen.set(base, n)
    return {
      id: n === 1 ? base : `${base}-${n}`,
      deck: 'formler' as const,
      topic: t.id,
      front: `Skriv formelen for **${f.name}**.`,
      back: '$$' + f.tex + '$$',
    }
  })
})

const pitfallCards: Flashcard[] = topics
  .filter((t) => t.pitfalls.length > 0)
  .map((t) => ({
    id: `p:${t.id}`,
    deck: 'fallgruver' as const,
    topic: t.id,
    front: `Hvilke fallgruver er typiske i **T${t.id} ${t.title}**?`,
    back: t.pitfalls.map((p) => `- ${p}`).join('\n'),
  }))

const taskTypeCards: Flashcard[] = taskTypes.map((t) => {
  const traps = t.traps.length ? `\n\n**Feller**\n\n${t.traps.map((x) => `- ${x}`).join('\n')}` : ''
  return {
    id: `t:${t.id}`,
    deck: 'oppgavetyper' as const,
    topic: t.topic,
    front: `**${t.title}**\n\n${t.task}`,
    back: `${t.why}\n\n**Slik gjør du det**\n\n${t.method.map((m, i) => `**${i + 1}.** ${m}`).join('\n\n')}${traps}`,
  }
})

export const flashcards: Flashcard[] = [...questionCards, ...formulaCards, ...pitfallCards, ...taskTypeCards]

export const deckCount = (deck: DeckId) => flashcards.filter((c) => c.deck === deck).length
