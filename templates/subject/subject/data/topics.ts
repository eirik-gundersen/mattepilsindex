// Innholdet i faget. Både sidene og LLM-konteksten (../context.ts) leser herfra. Bytt ut eksemplene.
export type Topic = {
  id: string
  title: string
  /** Fremgangsmåte, kort. Markdown og $…$ for formler. */
  method: string
}

export const topics: Topic[] = [
  { id: 'eksempel-1', title: 'Første tema', method: 'Skriv metoden her.' },
  { id: 'eksempel-2', title: 'Andre tema', method: 'Skriv metoden her.' },
]

export function getTopic(id: string) {
  return topics.find((t) => t.id === id)
}
