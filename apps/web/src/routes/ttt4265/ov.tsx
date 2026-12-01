// Øving: muntlig runde eller spørsmål. Modus og utvalg ligger i adressen, så de kan lenkes til.
import { Link, createFileRoute } from '@tanstack/react-router'
import { Flashcards } from '#/subjects/ttt4265/components/Flashcards'
import { Oral } from '#/subjects/ttt4265/components/Oral'
import { topics } from '#/subjects/ttt4265/data/topics'
import { isUtvalg } from '#/subjects/ttt4265/lib/deck'

type Search = { modus?: 'sporsmal'; utvalg?: string }

export const Route = createFileRoute('/ttt4265/ov')({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(s.modus === 'sporsmal' && { modus: 'sporsmal' as const }),
    ...(isUtvalg(s.utvalg, topics) && { utvalg: s.utvalg }),
  }),
  head: () => ({ meta: [{ title: 'Øv · TTT4265' }] }),
  component: Practice,
})

function Practice() {
  const { modus, utvalg } = Route.useSearch()
  const navigate = Route.useNavigate()
  return (
    <main className="wrap page stack">
      <h1 className="sr-only">Øv</h1>
      <nav className="tabs" aria-label="Øvingsform">
        <Link to="/ttt4265/ov" search={{}} activeOptions={{ exact: true }}>
          Muntlig
        </Link>
        <Link to="/ttt4265/ov" search={{ modus: 'sporsmal' }}>
          Spørsmål
        </Link>
      </nav>
      {modus === 'sporsmal' ? (
        <Flashcards utvalg={utvalg} onUtvalg={(u) => navigate({ search: { modus: 'sporsmal', utvalg: u }, replace: true, resetScroll: false })} />
      ) : (
        <Oral />
      )}
    </main>
  )
}
