// Formelark, delt i to ark: RISC-V Reference Card slik det ligger ved eksamen (data/refcard.ts)
// og det man må kunne selv (på linjert papir, som egne notater). Markdown-versjonen står i src/subjects/tdt4160/context.ts ('/formelark').
import { Link, createFileRoute } from '@tanstack/react-router'
import { Md } from '#/shared/components/Md'
import { Tex } from '#/shared/components/Tex'
import {
  formats,
  pseudo,
  pseudoNote,
  refcardSubtitle,
  registers,
  registersNote,
  rv32i,
  rv32iOmitted,
  rv32iShiftNote,
  rv32m,
  wordNote,
  type Instr,
} from '#/subjects/tdt4160/data/refcard'
import { sheet } from '#/subjects/tdt4160/data/sheet'
import { topics } from '#/subjects/tdt4160/data/topics'

export const Route = createFileRoute('/tdt4160/formelark')({
  head: () => ({ meta: [{ title: 'Formelark · TDT4160' }] }),
  component: Sheet,
})

/** Kortets innebygde formatering: `kode` blir skrivemaskinskrift, _tekst_ blir senket, $TeX$ settes med KaTeX og † heves. */
function Rich({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`|_[^_]+_|\$[^$]+\$|†)/g).filter(Boolean)
  return (
    <>
      {parts.map((p, i) =>
        p === '†' ? (
          <sup key={i}>†</sup>
        ) : p.startsWith('`') ? (
          <code key={i}>{p.slice(1, -1)}</code>
        ) : p.startsWith('_') ? (
          <sub key={i}>{p.slice(1, -1)}</sub>
        ) : p.startsWith('$') ? (
          <Tex key={i}>{p}</Tex>
        ) : (
          p
        ),
      )}
    </>
  )
}

function InstrTable({ title, version, groups, head = true }: { title: string; version: string; groups: Instr[][]; head?: boolean }) {
  return (
    <section className="ref-block">
      <h3 className="ref-h ref-h-left">
        {title} <small>{version}</small>
      </h3>
      <table className="ref-t ref-instr">
        {head && (
          <thead>
            <tr><th>Name</th><th colSpan={2}>Mnemonic</th><th className="ref-fmt">Fmt</th></tr>
          </thead>
        )}
        {groups.map((g, i) => (
          <tbody key={i}>
            {g.map((r) => (
              <tr key={r.op}>
                <td><Rich text={r.name} /></td>
                <td className="ref-mono">{r.op}</td>
                <td className="ref-mono">{r.args}</td>
                <td className="ref-fmt">{r.fmt}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </section>
  )
}

/** Rutene i bitdiagrammet: et felt dekker alle rutene mellom sine to bitnumre. */
const segments: [number, number][] = [[31, 31], [30, 25], [24, 21], [20, 20], [19, 15], [14, 12], [11, 8], [7, 7], [6, 0]]
const span = (hi: number, lo: number) => segments.filter(([h, l]) => h <= hi && l >= lo).length

function FormatTable() {
  return (
    <div className="ref-formats-wrap">
      <table className="ref-formats">
        <thead>
          <tr>
            <th />
            {segments.map(([h, l]) => (
              <th key={h} className={h === l ? 'one' : undefined}>
                {h === l ? <span>{h}</span> : <><span>{h}</span><span>{l}</span></>}
              </th>
            ))}
            <th className="ref-fmt">Fmt</th>
          </tr>
        </thead>
        <tbody>
          {formats.map((f) => (
            <tr key={f.fmt}>
              <td className="ref-aka">{f.aka && `(aka. ${f.aka})`}</td>
              {f.fields.map(([name, hi, lo]) => (
                <td key={name} colSpan={span(hi, lo)} className="ref-field">{name}</td>
              ))}
              <td className="ref-fmt">{f.fmt}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** RISC-V Reference Card slik det ligger ved eksamen: samme oppsett, tabeller og skrift som kortet. */
function RefCard() {
  return (
    <article className="ref" aria-labelledby="kort">
      <div className="ref-cols">
        <div className="ref-col">
          <header className="ref-top">
            <h2 id="kort"><b className="ref-logo">RISC-V</b> Reference Card</h2>
            <p>{refcardSubtitle}</p>
          </header>

          <section className="ref-block">
            <h3 className="ref-h">Integer Registers</h3>
            <table className="ref-t">
              <thead><tr><th>HW</th><th>ABI</th><th className="ref-c">Preserved</th><th>Comment</th></tr></thead>
              <tbody>
                {registers.map((r) => (
                  <tr key={r.hw + r.abi}>
                    <td className="ref-mono">{r.hw}</td>
                    <td className="ref-mono">{r.abi}</td>
                    <td className="ref-c">{r.preserved}</td>
                    <td>{r.comment}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="ref-small">{registersNote}</p>
          </section>
          <p className="ref-p">{wordNote.map((l) => <span key={l}>{l} </span>)}</p>

          <section className="ref-block">
            <h3 className="ref-h">Common Pseudoinstructions</h3>
            <table className="ref-t ref-pseudo">
              {pseudo.map((g) => (
                <tbody key={g.title}>
                  <tr><th colSpan={3} className="ref-group">{g.title}</th></tr>
                  {g.rows.map((r, i) =>
                    r.to.map((line, j) => (
                      <tr key={`${i}-${j}`}>
                        <td className="ref-mono">{j === 0 ? r.from : ''}</td>
                        <td className="ref-arrow">{j === 0 ? '→' : ''}</td>
                        <td className="ref-mono">{line}</td>
                      </tr>
                    )),
                  )}
                </tbody>
              ))}
            </table>
          </section>
          <p className="ref-p">{pseudoNote.map((l) => <span key={l}><Rich text={l} /> </span>)}</p>
        </div>

        <div className="ref-col">
          <InstrTable title="Base Integer Instruction Set (RV32I)" version="v2.1" groups={rv32i} />
          <p className="ref-small ref-after"><Rich text={rv32iOmitted} /></p>
          <p className="ref-small ref-foot"><Rich text={rv32iShiftNote} /></p>
          <InstrTable title="Integer Multiplication and Division (M)" version="v2.0" groups={rv32m} head={false} />
        </div>
      </div>
      <FormatTable />
    </article>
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

      <RefCard />

      <article className="nb-sheet" aria-labelledby="selv">
        <header className="nb-top">
          <h2 id="selv">Må kunne selv</h2>
          <p>Står ikke på kortet, og eget ark er ikke lov. Dette må sitte.</p>
        </header>
        <div className="nb-grid">
          {sheet.map((s) => (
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
