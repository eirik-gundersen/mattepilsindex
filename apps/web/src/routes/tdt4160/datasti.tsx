// Datastien på egen side: enkeltsykelprosessoren i P&H figur 4.21 (components/Datapath.tsx). ?modus=kontroll eller
// ?modus=baklengs åpner rett i øvingen, så eksamensoppgavene, forsiden og Øv kan lenke hit.
import { Link, createFileRoute } from '@tanstack/react-router'
import { Datapath, isMode, type Mode } from '#/subjects/tdt4160/components/Datapath'
import { Win } from '#/subjects/tdt4160/components/ui'

export const Route = createFileRoute('/tdt4160/datasti')({
  validateSearch: (s: Record<string, unknown>): { modus?: Mode } => (isMode(s.modus) && s.modus !== 'utforsk' ? { modus: s.modus } : {}),
  head: () => ({ meta: [{ title: 'Datasti · TDT4160' }] }),
  component: Page,
})

function Page() {
  const modus = Route.useSearch({ select: (s) => s.modus }) ?? 'utforsk'
  const navigate = Route.useNavigate()
  return (
    <Win
      title="Datasti"
      icon="chip"
      as="h1"
      menu={
        <>
          <span>Enkeltsykelprosessoren i P&amp;H figur 4.21</span>
          <Link to="/tdt4160/tema/$id" params={{ id: '3' }}>
            T3 Enkeltsykelprosessor
          </Link>
          <Link to="/tdt4160" hash="t-enkeltsykel-kontroll">
            Oppgavetypen
          </Link>
        </>
      }
    >
      <p className="lede">Kontrollsignalene har kommet på alle de fire siste eksamenene, med 12–24 poeng. Se hva hvert signal gjør, og øv på å sette dem selv.</p>
      <Datapath mode={modus} onMode={(m) => navigate({ search: m === 'utforsk' ? {} : { modus: m }, replace: true, resetScroll: false })} />
    </Win>
  )
}
