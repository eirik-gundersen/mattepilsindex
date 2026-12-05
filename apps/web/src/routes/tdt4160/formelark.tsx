// Formelark, delt i to: det man får på eksamen (RISC-V Reference Card) og det man må kunne selv
// (kontrollsignaler, tall og formlene fra alle temaene). Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/formelark').
import { Link, createFileRoute } from '@tanstack/react-router'
import { Md } from '#/shared/components/Md'
import { Tex } from '#/shared/components/Tex'
import { Win } from '#/subjects/tdt4160/components/ui'
import { sheet, type SheetPart } from '#/subjects/tdt4160/data/sheet'
import { topics } from '#/subjects/tdt4160/data/topics'

export const Route = createFileRoute('/tdt4160/formelark')({
  head: () => ({ meta: [{ title: 'Formelark · TDT4160' }] }),
  component: Sheet,
})

const onCard = sheet.filter((s) => s.onCard)
const notOnCard = sheet.filter((s) => !s.onCard)

function Part({ s }: { s: SheetPart }) {
  return (
    <Win id={s.id} title={s.title} icon="chip">
      <div className="sunken">
        <Md>{s.body}</Md>
      </div>
    </Win>
  )
}

function Sheet() {
  return (
    <>
      <Win title="Formelark" icon="notepad" as="h1">
        <p className="lede">
          På eksamen får du RISC-V Reference Card og en engelsk-norsk ordliste. Eget formelark er ikke lov.
        </p>
        <p>
          <a href="#kort">Får du på eksamen</a> · <a href="#selv">Må kunne selv</a>
        </p>
      </Win>

      <section className="stack" aria-labelledby="kort">
        <h2 className="section-title" id="kort">
          Får du på eksamen: RISC-V Reference Card
        </h2>
        <p className="muted">Dette står også på kortet. Øv på å finne det der, så går det fort på eksamen.</p>
        <div className="cols cols-even">
          {onCard.map((s) => (
            <Part key={s.id} s={s} />
          ))}
        </div>
      </section>

      <section className="stack" aria-labelledby="selv">
        <h2 className="section-title" id="selv">
          Ikke lov på eksamen: må kunne selv
        </h2>
        <p className="muted">Står ikke på kortet. Disse må du huske.</p>
        <div className="cols cols-even">
          <div className="stack">
            {notOnCard.map((s) => (
              <Part key={s.id} s={s} />
            ))}
          </div>
          <div className="stack">
            {topics.map((t) =>
              t.formulas.length ? (
                <Win key={t.id} title={`T${t.id} ${t.title}`} icon="folder">
                  <div className="sunken stack" style={{ gap: 8 }}>
                    {t.formulas.map((f) => (
                      <div key={f.name} className="formula">
                        <span className="formula-name">{f.name}</span>
                        <Tex as="div">{`$$${f.tex}$$`}</Tex>
                      </div>
                    ))}
                  </div>
                  <Link to="/tdt4160/tema/$id" params={{ id: t.id }} style={{ fontSize: '0.8125rem' }}>
                    Tema
                  </Link>
                </Win>
              ) : null,
            )}
          </div>
        </div>
      </section>
    </>
  )
}
