// Formelark: RISC-V-oppslag og formlene fra alle temaene. Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/formelark').
import { Link, createFileRoute } from '@tanstack/react-router'
import { Md } from '#/shared/components/Md'
import { Tex } from '#/shared/components/Tex'
import { Win } from '#/subjects/tdt4160/components/ui'
import { sheet } from '#/subjects/tdt4160/data/sheet'
import { topics } from '#/subjects/tdt4160/data/topics'

export const Route = createFileRoute('/tdt4160/formelark')({
  head: () => ({ meta: [{ title: 'Formelark · TDT4160' }] }),
  component: Sheet,
})

function Sheet() {
  return (
    <>
      <Win title="FORMLER.TXT · Formelark" icon="notepad" as="h1">
        <p className="lede">
          Oppslag til øving. På eksamen får du RISC-V Reference Card og ordlisten, ikke dette arket: formlene fra temaene må du kunne selv.
        </p>
      </Win>
      <div className="cols cols-even">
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
                  Til temaet
                </Link>
              </Win>
            ) : null,
          )}
        </div>
        <div className="stack">
          {sheet.map((s) => (
            <Win key={s.id} id={s.id} title={s.title} icon="chip">
              <div className="sunken">
                <Md>{s.body}</Md>
              </div>
            </Win>
          ))}
        </div>
      </div>
    </>
  )
}
