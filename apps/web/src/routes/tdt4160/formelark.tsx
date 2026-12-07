// Formelark, delt i to ark: det man får på eksamen (RISC-V Reference Card, satt opp som et trykt kort)
// og det man må kunne selv (på linjert papir, som egne notater). Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/formelark').
import { Link, createFileRoute } from '@tanstack/react-router'
import { Md } from '#/shared/components/Md'
import { Tex } from '#/shared/components/Tex'
import { sheet, type SheetPart } from '#/subjects/tdt4160/data/sheet'
import { topics } from '#/subjects/tdt4160/data/topics'

export const Route = createFileRoute('/tdt4160/formelark')({
  head: () => ({ meta: [{ title: 'Formelark · TDT4160' }] }),
  component: Sheet,
})

const onCard = sheet.filter((s) => s.onCard)
const notOnCard = sheet.filter((s) => !s.onCard)

/** Feltene i hvert format, fra bit 31 og nedover: [navn, høyeste bit, laveste bit]. */
const formats: [string, [string, number, number][]][] = [
  ['R', [['funct7', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['rd', 11, 7], ['opcode', 6, 0]]],
  ['I', [['imm[11:0]', 31, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['rd', 11, 7], ['opcode', 6, 0]]],
  ['S', [['imm[11:5]', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['imm[4:0]', 11, 7], ['opcode', 6, 0]]],
  ['SB', [['imm[12|10:5]', 31, 25], ['rs2', 24, 20], ['rs1', 19, 15], ['funct3', 14, 12], ['imm[4:1|11]', 11, 7], ['opcode', 6, 0]]],
  ['U', [['imm[31:12]', 31, 12], ['rd', 11, 7], ['opcode', 6, 0]]],
  ['UJ', [['imm[20|10:1|11|19:12]', 31, 12], ['rd', 11, 7], ['opcode', 6, 0]]],
]
const edges = [31, 25, 24, 20, 19, 15, 14, 12, 11, 7, 6, 0]

/** Formatene som et bitfelt-diagram: 32 kolonner, ett felt per rute. */
function Formats() {
  return (
    <div className="rc-formats" role="table" aria-label="Instruksjonsformatene, bit 31 til venstre">
      <div className="rc-bits" role="row" aria-hidden="true">
        <span />
        {Array.from({ length: 32 }, (_, i) => 31 - i).map((b) => (
          <span key={b} className={edges.includes(b) ? 'on' : undefined}>
            {edges.includes(b) ? b : ''}
          </span>
        ))}
      </div>
      {formats.map(([name, fields]) => (
        <div key={name} className="rc-format" role="row">
          <span className="rc-fmt" role="rowheader">{name}</span>
          {fields.map(([f, hi, lo]) => (
            <span
              key={f}
              role="cell"
              className={`rc-field ${f.startsWith('imm') ? 'imm' : ''} ${f === 'opcode' ? 'op' : ''}`}
              style={{ gridColumn: `${33 - hi} / ${34 - lo}` }}
              title={`bit ${hi}–${lo}`}
            >
              {f}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

/** Én blokk på kortet: nummerert stripe øverst og tettpakket innhold under. */
function CardPart({ s, n }: { s: SheetPart; n: number }) {
  // Formatene tegnes som diagram. ASCII-versjonen står igjen i dataene for markdown-versjonen.
  const body = s.id === 'formater' ? s.body.replace(/```[\s\S]*?```/, '') : s.body
  return (
    <section className={`rc-part rc-${s.id}`} id={s.id} aria-labelledby={`${s.id}-h`}>
      <h3 className="rc-h" id={`${s.id}-h`}>
        <span className="rc-n">{n}</span>
        {s.title}
      </h3>
      {s.id === 'formater' && <Formats />}
      <div className="rc-body">
        <Md>{body}</Md>
      </div>
    </section>
  )
}

function Sheet() {
  return (
    <div className="fs">
      <header className="fs-intro">
        <p className="fs-kicker">Formelark</p>
        <h1>Det du får, og det du må huske</h1>
        <p className="fs-lede">
          På eksamen får du RISC-V Reference Card og en engelsk-norsk ordliste. Eget formelark er ikke lov.
        </p>
        <nav className="fs-jump" aria-label="Hopp til">
          <a href="#kort">Kortet du får</a>
          <a href="#selv">Må kunne selv</a>
          <button type="button" className="lab-link" onClick={() => window.print()}>Skriv ut</button>
        </nav>
      </header>

      <article className="rc-sheet" aria-labelledby="kort">
        <header className="rc-top">
          <div>
            <p className="rc-eyebrow">Får du på eksamen</p>
            <h2 id="kort">RISC-V Reference Card</h2>
          </div>
          <p className="rc-note">Det samme står på kortet. Øv på å finne det her, så går det fort på eksamen.</p>
        </header>
        <div className="rc-grid">
          {onCard.map((s, i) => (
            <CardPart key={s.id} s={s} n={i + 1} />
          ))}
        </div>
        <footer className="rc-foot">
          <span>TDT4160 Datamaskiner</span>
          <span>RV32I · side 1</span>
        </footer>
      </article>

      <article className="nb-sheet" aria-labelledby="selv">
        <header className="nb-top">
          <h2 id="selv">Må kunne selv</h2>
          <p>Står ikke på kortet, og eget ark er ikke lov. Dette må sitte.</p>
        </header>
        <div className="nb-grid">
          {notOnCard.map((s) => (
            <section key={s.id} className="nb-part" id={s.id} aria-labelledby={`${s.id}-h`}>
              <h3 id={`${s.id}-h`}>{s.title}</h3>
              <Md>{s.body}</Md>
            </section>
          ))}
          {topics.map((t) =>
            t.formulas.length ? (
              <section key={t.id} className="nb-part" aria-labelledby={`f-${t.id}`}>
                <h3 id={`f-${t.id}`}>
                  T{t.id} {t.title}
                  <Link to="/tdt4160/tema/$id" params={{ id: t.id }} className="nb-link">
                    tema →
                  </Link>
                </h3>
                <div className="nb-formulas">
                  {t.formulas.map((f) => (
                    <div key={f.name} className="formula">
                      <span className="formula-name">{f.name}</span>
                      <Tex as="div">{`$$${f.tex}$$`}</Tex>
                    </div>
                  ))}
                </div>
              </section>
            ) : null,
          )}
        </div>
      </article>
    </div>
  )
}
