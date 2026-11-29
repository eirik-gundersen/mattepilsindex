// Alle fag som har src/subjects/<kode>/context.ts. Plukkes opp automatisk ved build.
import type { SubjectContext } from './context'

const modules = import.meta.glob<{ context: SubjectContext }>('../../subjects/*/context.ts', { eager: true })

export const contexts: Record<string, SubjectContext> = Object.fromEntries(
  Object.entries(modules).map(([path, mod]) => [path.split('/').at(-2)!, mod.context]),
)
