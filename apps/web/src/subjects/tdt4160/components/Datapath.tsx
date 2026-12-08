// Enkeltsykelprosessoren (P&H figur 4.21) som interaktivt diagram, med egen tegning. Tre moduser:
//  Utforsk: velg en instruksjon og se hvilke ledninger som brukes, med verdiene på. «Følg signalet» går gjennom
//           IF, ID, EX, MEM og WB.
//  Sett kontrollordet: eksamensoppgaven. Diagrammet viser hva kontrollordet ditt gjør mens du fyller det ut,
//           og rettingen bruker eksamensregelen (+0,5 / −0,25).
//  Finn instruksjonen: motsatt vei, fra kontrollord til instruksjonsklasse.
// Logikken (maskinkode, kontrollord, simulering og retting) ligger i lib/datapath.ts. Diagrammet står på sin egen side
// (/datasti, modusen i adressen) og på temasiden for T3 (modusen lagres som ui:datasti).
import { useEffect, useMemo, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import {
  aluCode, asm, controlFor, effects, fields, grade, hex, klassFromControl, klassName, klasses, randomInstr,
  signals, simulate, stageText, stageWires, stages, why, type Bit, type Graded, type Instr, type Klass, type Op,
  type PartialControl, type Signal, type Sim, type Stage, type Wire,
} from '../lib/datapath'
import { pick, seeded } from '../lib/drill/rand'
import { store, type DrillEvent } from '../lib/store'

export type Mode = 'utforsk' | 'kontroll' | 'baklengs'
export const isMode = (v: unknown): v is Mode => v === 'utforsk' || v === 'kontroll' || v === 'baklengs'
type Pt = readonly [number, number]

const newSeed = () => Math.floor(Math.random() * 2 ** 32)
const fmt = (n: number) => String(n).replace('.', ',').replace('-', '−')

/** Uten `mode` husker komponenten modusen selv (ui:datasti). Siden /datasti styrer den med adressen i stedet. */
export function Datapath({ mode: controlled, onMode }: { mode?: Mode; onMode?: (m: Mode) => void } = {}) {
  const hydrated = useHydrated()
  const [stored, setStored] = store.useStored<Mode>('ui:datasti', 'utforsk')
  const mode: Mode = controlled ?? (hydrated && isMode(stored) ? stored : 'utforsk')
  const setMode = onMode ?? setStored

  return (
    <div className="dp">
      <nav className="tabs dp-tabs" aria-label="Modus">
        {(
          [
            ['utforsk', 'Utforsk'],
            ['kontroll', 'Sett kontrollordet'],
            ['baklengs', 'Finn instruksjonen'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => setMode(id)}>
            {label}
          </button>
        ))}
      </nav>
      {mode === 'utforsk' ? <Explore /> : mode === 'kontroll' ? <SetControl /> : <FindClass />}
    </div>
  )
}

// ── Utforsk ─────────────────────────────────────────────────

const choices: { id: string; label: string; op: Op; taken?: boolean }[] = [
  { id: 'add', label: 'add', op: 'add' },
  { id: 'sub', label: 'sub', op: 'sub' },
  { id: 'and', label: 'and', op: 'and' },
  { id: 'or', label: 'or', op: 'or' },
  { id: 'lw', label: 'lw', op: 'lw' },
  { id: 'sw', label: 'sw', op: 'sw' },
  { id: 'beq1', label: 'beq (hopper)', op: 'beq', taken: true },
  { id: 'beq0', label: 'beq (hopper ikke)', op: 'beq', taken: false },
]

function Explore() {
  const [choice, setChoice] = useState('lw')
  const [seed, setSeed] = useState(4160)
  const [stage, setStage] = useState<number | null>(null)
  const [playing, setPlaying] = useState(false)
  const [hoverWire, setHoverWire] = useState<Wire | null>(null)
  const c = choices.find((x) => x.id === choice) ?? choices[0]
  const instr = useMemo(() => randomInstr(seeded(seed), c.op, { taken: c.taken }), [seed, c.op, c.taken])
  const control = controlFor(instr)
  const sim = simulate(instr, control)

  useEffect(() => {
    if (!playing) return
    const t = setTimeout(() => {
      if (stage === null || stage < stages.length - 1) setStage(stage === null ? 0 : stage + 1)
      else setPlaying(false)
    }, stage === null ? 200 : 2200)
    return () => clearTimeout(t)
  }, [playing, stage])

  const pickChoice = (id: string) => {
    setChoice(id)
    setStage(null)
    setPlaying(false)
  }

  return (
    <>
      <div className="row dp-picker" role="group" aria-label="Instruksjon">
        {choices.map((x) => (
          <button key={x.id} type="button" className={`dp-chip${x.id === choice ? ' on' : ''}`} aria-pressed={x.id === choice} onClick={() => pickChoice(x.id)}>
            {x.label}
          </button>
        ))}
        <button type="button" className="dp-link" onClick={() => setSeed(newSeed())} title="Andre registre og verdier">
          Nye verdier ↻
        </button>
      </div>

      <InstrLine instr={instr} sim={sim} hoverWire={hoverWire} setHoverWire={setHoverWire} />

      <Diagram instr={instr} sim={sim} control={control} stage={stage} hoverWire={hoverWire} />

      <div className="dp-steps">
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn btn-sm" onClick={() => (playing ? setPlaying(false) : (setStage(null), setPlaying(true)))}>
            {playing ? 'Stopp' : '▶ Følg signalet'}
          </button>
          <div className="dp-stages" role="group" aria-label="Trinn">
            {stages.map((st, n) => (
              <button
                key={st}
                type="button"
                className={stage === n ? 'on' : stage !== null && n < stage ? 'done' : ''}
                aria-pressed={stage === n}
                onClick={() => {
                  setPlaying(false)
                  setStage(stage === n ? null : n)
                }}
              >
                {st}
              </button>
            ))}
          </div>
          {stage !== null && (
            <button
              type="button"
              className="dp-link"
              onClick={() => {
                setPlaying(false)
                setStage(null)
              }}
            >
              Vis alt
            </button>
          )}
        </div>
        <p className="dp-stage-text" aria-live="polite">
          {stage === null ? (
            <>
              <b>Én klokkesykel:</b> {effects(sim, instr).join(', ')}. Velg et trinn eller trykk «Følg signalet» for å se rekkefølgen.
            </>
          ) : (
            <>
              <b>{stages[stage]}:</b> {stageText(stages[stage], instr, sim)}
            </>
          )}
        </p>
      </div>

      <ControlTable instr={instr} />
    </>
  )
}

function ControlTable({ instr }: { instr: Instr }) {
  const c = controlFor(instr)
  const rows = signals.filter((s) => s !== 'ALUOp0')
  return (
    <div className="dp-table-wrap">
      <table className="dp-table">
        <caption>Kontrollordet for {asm(instr)}</caption>
        <tbody>
          {rows.map((s) => (
            <tr key={s}>
              <th scope="row">{s === 'ALUOp1' ? 'ALUOp' : s}</th>
              <td className={`dp-v dp-v-${s === 'ALUOp1' ? 'n' : c[s] === 'X' ? 'x' : c[s]}`}>{s === 'ALUOp1' ? `${c.ALUOp1}${c.ALUOp0}` : c[s]}</td>
              <td>{why(instr, s)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Assembly, maskinkoden i heksadesimal og feltene. Hold over et felt for å se ledningen det går ut på. */
function InstrLine({ instr, sim, hoverWire, setHoverWire }: { instr: Instr; sim: Sim; hoverWire?: Wire | null; setHoverWire?: (w: Wire | null) => void }) {
  return (
    <div className="dp-instr">
      <div className="dp-asm">
        <code>{asm(instr)}</code>
        <span className="dp-hex">{hex(sim.word)}</span>
        <span className="dp-pc">PC = {instr.pc}</span>
      </div>
      <div className="dp-fields" aria-label="Feltene i instruksjonsordet">
        {fields(instr).map((f) => (
          <span
            key={`${f.hi}`}
            className={`dp-field dp-f-${f.name.replace(/\W.*/, '')}${hoverWire && f.feeds === hoverWire ? ' is-hover' : ''}`}
            style={{ flexGrow: f.hi - f.lo + 1 }}
            onPointerEnter={() => setHoverWire?.(f.feeds)}
            onPointerLeave={() => setHoverWire?.(null)}
          >
            <span className="dp-field-bits">{f.bits}</span>
            <span className="dp-field-name">
              {f.name} <span className="dp-field-range">{f.hi === f.lo ? f.hi : `${f.hi}–${f.lo}`}</span>
            </span>
          </span>
        ))}
      </div>
    </div>
  )
}

// ── Sett kontrollordet ──────────────────────────────────────

const practiceOps: Op[] = ['add', 'sub', 'and', 'or', 'lw', 'sw', 'beq', 'beq']

function SetControl() {
  const [seed, setSeed] = useState(2026)
  const instr = useMemo(() => {
    const r = seeded(seed)
    return randomInstr(r, pick(r, practiceOps))
  }, [seed])
  const [answer, setAnswer] = useState<PartialControl>({})
  const [result, setResult] = useState<Graded | null>(null)
  const [showRight, setShowRight] = useState(true)
  const [score, setScore] = useState({ n: 0, perfect: 0, points: 0, max: 0 })
  const right = controlFor(instr)
  const checked = result !== null
  const shown = checked && showRight ? right : answer
  const sim = simulate(instr, shown)
  const mine = simulate(instr, answer)
  const set = (s: Signal, v: Bit) => !checked && setAnswer((a) => ({ ...a, [s]: a[s] === v ? undefined : v }))
  const filled = signals.filter((s) => answer[s] !== undefined).length
  const wrong = result ? signals.filter((s) => result.marks[s] === 'feil' || result.marks[s] === 'burde-vaert-x') : []

  const check = () => {
    const g = grade(instr, answer)
    setResult(g)
    setShowRight(!g.allRight)
    setScore((s) => ({ n: s.n + 1, perfect: s.perfect + (g.allRight ? 1 : 0), points: s.points + g.points, max: s.max + g.max }))
    store.log<DrillEvent>('drill', { drill: 'datasti-kontrollord', ok: g.allRight })
  }
  const next = () => {
    setSeed(newSeed())
    setAnswer({})
    setResult(null)
  }

  return (
    <>
      <div className="dp-task">
        <p className="dp-q">
          Hva blir kontrollsignalene for <code>{asm(instr)}</code>?
          {instr.op === 'beq' && (
            <span className="dp-q-note">
              {' '}
              x{instr.rs1} = {instr.regs[instr.rs1]} og x{instr.rs2} = {instr.regs[instr.rs2]}.
            </span>
          )}
        </p>
        <p className="muted dp-q-rule">Bruk X der du kan. Riktig gir 0,5 poeng, feil −0,25 og tomt 0, som på eksamen. Diagrammet viser hva kontrollordet ditt gjør.</p>
      </div>

      <div className="dp-practice">
        <div className="dp-signals" role="group" aria-label="Kontrollsignaler">
          {signals.map((s) => {
            const mark = result?.marks[s]
            return (
              <div key={s} className={`dp-sig${mark ? ` is-${mark}` : ''}`}>
                <span className="dp-sig-name">{s}</span>
                <span className="dp-seg" role="radiogroup" aria-label={s}>
                  {([0, 1, 'X'] as const).map((v) => (
                    <button key={v} type="button" role="radio" aria-checked={answer[s] === v} disabled={checked} onClick={() => set(s, v)}>
                      {v}
                    </button>
                  ))}
                </span>
                <span className="dp-sig-mark" aria-live="polite">
                  {mark === 'riktig' ? '✓' : mark === 'tom' ? `${right[s]}` : mark ? `✗ ${right[s]}` : ''}
                </span>
              </div>
            )
          })}
          <div className="row dp-actions">
            {checked ? (
              <button type="button" className="btn" onClick={next} autoFocus>
                Neste instruksjon →
              </button>
            ) : (
              <button type="button" className="btn" onClick={check} disabled={filled === 0}>
                Sjekk
              </button>
            )}
            {!checked && filled > 0 && (
              <button type="button" className="dp-link" onClick={() => setAnswer({})}>
                Nullstill
              </button>
            )}
            {!checked && (
              <button type="button" className="dp-link" onClick={next}>
                Hopp over
              </button>
            )}
          </div>
        </div>

        <div className="dp-practice-side">
          {result ? (
            <div className={`dp-result${result.allRight ? ' is-perfect' : ''}`}>
              <p className="dp-score">
                <b>{fmt(result.points)}</b> av {fmt(result.max)} poeng{result.allRight ? ' · helt riktig!' : ''}
              </p>
              {wrong.length > 0 && (
                <ul className="dp-why">
                  {wrong.map((s) => (
                    <li key={s}>
                      <b>
                        {s} = {right[s]}
                      </b>
                      : {why(instr, s)}
                      {result.marks[s] === 'burde-vaert-x' && <span className="muted"> Både 0 og 1 virker i maskinvaren, men eksamen vil ha X.</span>}
                    </li>
                  ))}
                </ul>
              )}
              <div className="dp-fx">
                <div>
                  <span className="dp-fx-label">Ditt kontrollord</span>
                  {effects(mine, instr).join(' · ')}
                </div>
                <div>
                  <span className="dp-fx-label">Riktig</span>
                  {effects(simulate(instr, right), instr).join(' · ')}
                </div>
              </div>
              {!result.allRight && (
                <button type="button" className="dp-link" onClick={() => setShowRight(!showRight)}>
                  Diagrammet viser {showRight ? 'riktig kontrollord. Vis ditt' : 'ditt kontrollord. Vis riktig'}
                </button>
              )}
            </div>
          ) : (
            <div className="dp-live">
              <span className="dp-fx-label">Det kontrollordet ditt gjør nå</span>
              {filled === 0 ? <span className="muted">Sett signalene først.</span> : effects(mine, instr).join(' · ')}
            </div>
          )}
          {score.n > 0 && (
            <p className="muted dp-session">
              Denne økta: {score.perfect} av {score.n} helt riktige · {fmt(score.points)} av {fmt(score.max)} poeng
            </p>
          )}
        </div>
      </div>

      <Diagram instr={instr} sim={sim} control={shown} wrong={checked ? wrong : []} />
    </>
  )
}

// ── Finn instruksjonen ──────────────────────────────────────

function FindClass() {
  const [seed, setSeed] = useState(4)
  const instr = useMemo(() => {
    const r = seeded(seed)
    return randomInstr(r, pick(r, ['add', 'lw', 'sw', 'beq', 'or', 'lw', 'sw', 'beq'] as Op[]))
  }, [seed])
  const [guess, setGuess] = useState<Klass | null>(null)
  const [score, setScore] = useState({ n: 0, ok: 0 })
  const control = controlFor(instr)
  const word: PartialControl = { ...control, PCSrc: undefined }
  const sim = simulate(instr, word)
  const right = klassFromControl(control)
  const answered = guess !== null

  const choose = (k: Klass) => {
    if (answered) return
    setGuess(k)
    setScore((s) => ({ n: s.n + 1, ok: s.ok + (k === right ? 1 : 0) }))
    store.log<DrillEvent>('drill', { drill: 'datasti-baklengs', ok: k === right })
  }

  return (
    <>
      <div className="dp-task">
        <p className="dp-q">Hvilken instruksjonsklasse gir dette kontrollordet?</p>
        <div className="dp-word" aria-label="Kontrollordet">
          {signals
            .filter((s) => s !== 'PCSrc' && s !== 'ALUOp0')
            .map((s) => (
              <span key={s} className="dp-word-cell">
                <span className="dp-word-name">{s === 'ALUOp1' ? 'ALUOp' : s}</span>
                <span className={`dp-v dp-v-${s === 'ALUOp1' ? 'n' : control[s] === 'X' ? 'x' : control[s]}`}>{s === 'ALUOp1' ? `${control.ALUOp1}${control.ALUOp0}` : control[s]}</span>
              </span>
            ))}
        </div>
        <div className="row dp-answers">
          {klasses.map((k) => (
            <button
              key={k}
              type="button"
              className={`btn${answered && k === right ? ' is-right' : answered && k === guess ? ' is-wrong' : ''}`}
              disabled={answered && k !== guess && k !== right}
              onClick={() => choose(k)}
            >
              {klassName[k]}
            </button>
          ))}
        </div>
        {answered && (
          <div className={`dp-result${guess === right ? ' is-perfect' : ''}`}>
            <p className="dp-score">{guess === right ? 'Riktig!' : `Det er ${klassName[right ?? 'R']}.`}</p>
            <p className="dp-clue">{clue(right ?? 'R')}</p>
            <div className="row" style={{ gap: 12 }}>
              <button
                type="button"
                className="btn"
                autoFocus
                onClick={() => {
                  setSeed(newSeed())
                  setGuess(null)
                }}
              >
                Neste →
              </button>
              <span className="muted dp-session">
                {score.ok} av {score.n} riktige denne økta
              </span>
            </div>
          </div>
        )}
      </div>
      <Diagram instr={instr} sim={sim} control={word} values={false} />
    </>
  )
}

function clue(k: Klass) {
  return {
    R: 'ALUOp = 10 betyr at funct-feltene bestemmer operasjonen. ALUSrc = 0 gir to registeroperander, og MemtoReg = 0 med RegWrite = 1 skriver ALU-resultatet til rd. Funct3 og funct7 sier om det er add, sub, and eller or.',
    lw: 'MemRead = 1 og MemtoReg = 1: ordet fra minnet skrives til et register. ALUSrc = 1 og ALUOp = 00 regner adressen rs1 + immediate.',
    sw: 'MemWrite = 1 og RegWrite = 0: verdien i rs2 lagres i minnet, og ingen register endres. Derfor er MemtoReg X.',
    beq: 'Branch = 1 og ALUOp = 01: ALU-en trekker fra for å sammenligne rs1 og rs2. Ingenting skrives, så MemtoReg er X.',
  }[k]
}

// ── Diagrammet ──────────────────────────────────────────────

type BlockId = 'pc' | 'imem' | 'add4' | 'addb' | 'shl' | 'pcmux' | 'and' | 'ctrl' | 'regs' | 'immgen' | 'alusrc' | 'alu' | 'aluctl' | 'dmem' | 'wbmux'

const blockInfo: Record<BlockId, string> = {
  pc: 'PC (programtelleren) har adressen til instruksjonen som kjøres nå. Den får ny verdi på slutten av sykelen.',
  imem: 'Instruksjonsminnet gir ut instruksjonsordet på adressen fra PC. Det blir bare lest, aldri skrevet.',
  add4: 'Legger 4 til PC: adressen til neste instruksjon.',
  addb: 'Regner hoppmålet PC + forskyvning. Den regner hver sykel, men svaret brukes bare når PCSrc = 1.',
  shl: 'Shift left 1: ImmGen gir forskyvningen for beq i halvord, så den skiftes én plass til venstre (ganges med 2).',
  pcmux: 'PC-muxen velger neste PC: PC + 4 (0) eller hoppmålet (1). Den styres av PCSrc.',
  and: 'PCSrc = Branch AND Zero. Hoppet tas bare for beq når ALU-resultatet er 0, altså når registerverdiene er like.',
  ctrl: 'Kontrollenheten leser opcode (bit 6–0) og setter alle kontrollsignalene.',
  regs: 'Registerfila leser to registre samtidig (bit 19–15 og 24–20) og skriver til rd (bit 11–7) på slutten av sykelen når RegWrite = 1.',
  immgen: 'ImmGen plukker ut konstanten fra instruksjonsordet og fortegnsutvider den til 32 bit. Formatet (I, S eller B) bestemmer hvilke bit som brukes.',
  alusrc: 'ALUSrc-muxen velger ALU-ens andre operand: rs2-verdien (0) eller immediate (1).',
  alu: 'ALU-en regner det ALU control ber om. Zero blir 1 når resultatet er 0, og brukes av beq.',
  aluctl: 'ALU control lager den 4-bits ALU-koden fra ALUOp og funct-feltene (bit 30 og 14–12).',
  dmem: 'Dataminnet leses når MemRead = 1 og skrives når MemWrite = 1. Adressen kommer fra ALU-en, skrivedata fra rs2.',
  wbmux: 'MemtoReg-muxen velger hva som skrives tilbake: ALU-resultatet (0) eller det som ble lest fra minnet (1).',
}

type WireDef = { pts: Pt[]; dots?: Pt[]; pill?: Pt }

const W: Record<Wire, WireDef> = {
  'pc-imem': { pts: [[66, 285], [100, 285]] },
  'pc-add4': { pts: [[66, 285], [80, 285], [80, 45], [120, 45]], dots: [[80, 285], [80, 45]] },
  'pc-addb': { pts: [[66, 285], [80, 285], [80, 16], [626, 16], [626, 27], [640, 27]], dots: [[80, 285], [80, 45]] },
  'add4-mux': { pts: [[160, 62], [186, 62], [186, 104], [744, 104], [744, 82], [760, 82]], pill: [430, 104] },
  'addb-mux': { pts: [[680, 44], [760, 44]], pill: [720, 44] },
  'mux-pc': { pts: [[782, 63], [800, 63], [800, 0], [14, 0], [14, 285], [30, 285]], pill: [420, 0] },
  'inst-ctrl': { pts: [[210, 290], [240, 290], [240, 170], [264, 170]], dots: [[240, 290]] },
  'inst-rs1': { pts: [[210, 290], [240, 290], [240, 270], [320, 270]], dots: [[240, 290]], pill: [303, 270] },
  'inst-rs2': { pts: [[210, 290], [240, 290], [240, 300], [320, 300]], dots: [[240, 290]], pill: [303, 300] },
  'inst-rd': { pts: [[210, 290], [240, 290], [240, 330], [320, 330]], dots: [[240, 290]], pill: [303, 330] },
  'inst-imm': { pts: [[210, 290], [240, 290], [240, 470], [346, 470]], dots: [[240, 290]] },
  'inst-aluctl': { pts: [[210, 290], [240, 290], [240, 510], [590, 510], [590, 488]], dots: [[240, 290]] },
  'rd1-alu': { pts: [[440, 285], [560, 285]], pill: [474, 285] },
  'rd2-mux': { pts: [[440, 352], [462, 352], [462, 322], [490, 322]], dots: [[462, 352]], pill: [476, 322] },
  'rd2-dmem': { pts: [[440, 352], [462, 352], [462, 425], [664, 425], [664, 385], [680, 385]], dots: [[462, 352]], pill: [612, 425] },
  'imm-mux': { pts: [[414, 470], [476, 470], [476, 368], [490, 368]], dots: [[450, 470]], pill: [476, 398] },
  'imm-shl': { pts: [[414, 470], [450, 470], [450, 61], [584, 61]], dots: [[450, 470]], pill: [450, 232] },
  'shl-addb': { pts: [[620, 61], [640, 61]] },
  'mux-alu': { pts: [[512, 345], [536, 345], [536, 370], [560, 370]], pill: [524, 345] },
  'aluctl-alu': { pts: [[590, 452], [590, 381]], pill: [590, 406] },
  'alu-dmem': { pts: [[620, 345], [680, 345]], dots: [[650, 345]], pill: [664, 345] },
  'alu-wbmux': { pts: [[620, 345], [650, 345], [650, 447], [830, 447], [830, 368], [850, 368]], dots: [[650, 345]], pill: [740, 447] },
  'zero-and': { pts: [[620, 300], [640, 300], [640, 135], [700, 135]], pill: [640, 222] },
  'dmem-wbmux': { pts: [[800, 322], [850, 322]], pill: [825, 322] },
  'wbmux-reg': { pts: [[872, 345], [900, 345], [900, 540], [290, 540], [290, 372], [320, 372]], pill: [600, 540] },
}

/** Kontrollsignalene: linjen fra kontrollenheten, hvor merket med verdien står, og hvor navnet står. */
type CtlId = 'Branch' | 'MemRead' | 'MemtoReg' | 'ALUOp' | 'MemWrite' | 'ALUSrc' | 'RegWrite' | 'PCSrc'
const C: Record<CtlId, { pts: Pt[]; badge: Pt; name: Pt }> = {
  Branch: { pts: [[324, 128], [690, 128], [690, 121], [700, 121]], badge: [664, 128], name: [327, 125] },
  MemRead: { pts: [[331, 142], [820, 142], [820, 432], [740, 432], [740, 410]], badge: [790, 432], name: [334, 139] },
  MemtoReg: { pts: [[335, 156], [861, 156], [861, 300]], badge: [861, 282], name: [338, 153] },
  ALUOp: { pts: [[336, 170], [548, 170], [548, 470], [556, 470]], badge: [548, 438], name: [339, 167] },
  MemWrite: { pts: [[335, 184], [740, 184], [740, 260]], badge: [740, 240], name: [338, 181] },
  ALUSrc: { pts: [[331, 198], [501, 198], [501, 300]], badge: [501, 250], name: [334, 195] },
  RegWrite: { pts: [[324, 212], [380, 212], [380, 250]], badge: [380, 233], name: [327, 209] },
  PCSrc: { pts: [[728, 128], [771, 128], [771, 98]], badge: [771, 114], name: [776, 124] },
}

const d = (pts: readonly Pt[]) => pts.map(([x, y], n) => `${n ? 'L' : 'M'}${x} ${y}`).join(' ')
const adder = (x: number, y: number, w: number, h: number) =>
  [[x, y], [x + w, y + h * 0.25], [x + w, y + h * 0.75], [x, y + h], [x, y + h * 0.6], [x + w * 0.2, y + h * 0.5], [x, y + h * 0.4]].map((p) => p.join(',')).join(' ')

function Diagram({
  instr,
  sim,
  control,
  stage = null,
  hoverWire = null,
  wrong = [],
  values = true,
}: {
  instr: Instr
  sim: Sim
  control: PartialControl
  stage?: number | null
  hoverWire?: Wire | null
  wrong?: Signal[]
  values?: boolean
}) {
  const [hover, setHover] = useState<BlockId | null>(null)
  const visible = (w: Wire) => stage === null || stages.slice(0, stage + 1).some((st) => stageWires[st].includes(w))
  const isNow = (w: Wire) => stage !== null && stageWires[stages[stage] as Stage].includes(w)
  const on = (w: Wire) => sim.used.has(w) && visible(w)
  const ctlVisible = stage === null || stage >= 1
  const fieldRs2 = (sim.word >>> 20) & 31

  const val: Partial<Record<Wire, string | null>> = {
    'add4-mux': String(sim.pc4),
    'addb-mux': sim.target === null ? null : String(sim.target),
    'mux-pc': sim.nextPc === null ? '?' : String(sim.nextPc),
    'inst-rs1': `x${instr.rs1}`,
    'inst-rs2': `x${fieldRs2}`,
    'inst-rd': `x${instr.rd}`,
    'rd1-alu': String(sim.rd1),
    'rd2-mux': String(sim.rd2),
    'rd2-dmem': String(sim.rd2),
    'imm-mux': sim.imm === null ? null : String(sim.imm),
    'imm-shl': sim.imm === null ? null : String(sim.imm),
    'mux-alu': sim.aluB === null ? '?' : String(sim.aluB),
    'aluctl-alu': sim.fn ? aluCode[sim.fn] : '?',
    'alu-dmem': sim.alu === null ? '?' : String(sim.alu),
    'alu-wbmux': sim.alu === null ? '?' : String(sim.alu),
    'zero-and': sim.zero === null ? '?' : String(sim.zero),
    'dmem-wbmux': sim.memData === null ? '?' : String(sim.memData),
    'wbmux-reg': sim.wb === null ? '?' : String(sim.wb),
  }

  const ctlValue = (id: CtlId): string => {
    if (id === 'ALUOp') return `${control.ALUOp1 ?? '·'}${control.ALUOp0 ?? '·'}`
    if (id === 'PCSrc') return sim.pcSrc === null ? (control.PCSrc === undefined ? '·' : String(control.PCSrc)) : String(sim.pcSrc)
    const v = control[id]
    return v === undefined ? '·' : String(v)
  }
  const ctlClass = (id: CtlId) => {
    const v = ctlValue(id)
    return v.includes('1') ? 'is-1' : v === 'X' || v.includes('X') ? 'is-x' : v.includes('·') ? 'is-unset' : 'is-0'
  }
  const isWrong = (id: CtlId) => (id === 'ALUOp' ? wrong.includes('ALUOp1') || wrong.includes('ALUOp0') : wrong.includes(id as Signal))

  const block = (id: BlockId) => ({
    className: `dp-block${hover === id ? ' is-hover' : ''}`,
    onPointerEnter: () => setHover(id),
    onPointerLeave: () => setHover((h) => (h === id ? null : h)),
  })

  const order = (Object.keys(W) as Wire[]).sort((a, b) => Number(on(a)) - Number(on(b)))
  const regNote = sim.regWrite && sim.regWrite !== 'ukjent' && stage === null ? `x${sim.regWrite.rd} ← ${sim.regWrite.value ?? '?'}` : null
  const memNote =
    stage !== null && stage < 3
      ? null
      : sim.memWrite && sim.memWrite !== 'ukjent'
        ? `Mem[${sim.memWrite.addr ?? '?'}] ← ${sim.memWrite.value}`
        : sim.memRead === true
          ? `Mem[${sim.alu ?? '?'}] = ${sim.memData ?? '?'}`
          : null

  return (
    <figure className="dp-figure">
      <div className="dp-scroll">
        <svg className="dp-svg" viewBox="-6 -14 926 574" role="img" aria-label={`Datastien i en enkeltsykelprosessor mens den kjører ${asm(instr)}`}>
          <defs>
            <marker id="dp-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L8 4 L0 8 z" className="dp-arrowhead" />
            </marker>
            <marker id="dp-arrow-on" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L8 4 L0 8 z" className="dp-arrowhead on" />
            </marker>
          </defs>

          {/* Kontrollinjene ligger under ledningene. */}
          <g className={`dp-ctls${ctlVisible ? '' : ' is-hidden'}`}>
            {(Object.keys(C) as CtlId[]).map((id) => (
              <path key={id} d={d(C[id].pts)} className={`dp-ctl ${ctlClass(id)}`} />
            ))}
          </g>

          {/* Ledningene: de som brukes, tegnes øverst og har en strøm som flyter. */}
          <g>
            {order.map((w) => {
              const def = W[w]
              const lit = on(w)
              return (
                <g key={w} className={`dp-wire-g${lit ? ' on' : ''}${isNow(w) && lit ? ' now' : ''}${hoverWire === w ? ' is-hover' : ''}`}>
                  <path d={d(def.pts)} className="dp-wire" markerEnd={`url(#${lit ? 'dp-arrow-on' : 'dp-arrow'})`} />
                  {lit && <path d={d(def.pts)} className="dp-flow" />}
                  {def.dots?.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r={2.6} className="dp-dot" />)}
                </g>
              )
            })}
          </g>

          {/* Bitfeltene som går ut fra instruksjonsbussen. */}
          <g className="dp-bits">
            <text x={236} y={165} textAnchor="end">[6–0]</text>
            <text x={244} y={265}>[19–15]</text>
            <text x={244} y={295}>[24–20]</text>
            <text x={244} y={325}>[11–7]</text>
            <text x={250} y={465}>[31–0]</text>
            <text x={298} y={505}>[30, 14–12]</text>
          </g>

          {/* Delene */}
          <g {...block('pc')}>
            <rect x={30} y={250} width={36} height={70} rx={4} />
            <text x={48} y={282} className="dp-title" textAnchor="middle">PC</text>
            <text x={48} y={298} className="dp-state" textAnchor="middle">{instr.pc}</text>
          </g>
          <g {...block('imem')}>
            <rect x={100} y={230} width={110} height={120} rx={4} />
            <text x={155} y={326} className="dp-title" textAnchor="middle">Instruction</text>
            <text x={155} y={339} className="dp-title" textAnchor="middle">memory</text>
            <text x={105} y={279} className="dp-pin">Read address</text>
            <text x={205} y={304} className="dp-pin" textAnchor="end">Instruction</text>
          </g>
          <g {...block('add4')}>
            <polygon points={adder(120, 34, 40, 56)} />
            <text x={146} y={66} className="dp-title" textAnchor="middle">Add</text>
            <text x={106} y={82} className="dp-const">4</text>
          </g>
          <path d="M112 79 L120 79" className="dp-wire dp-const-wire" />
          <g {...block('shl')}>
            <rect x={584} y={50} width={36} height={22} rx={11} />
            <text x={602} y={64} className="dp-small" textAnchor="middle">≪ 1</text>
          </g>
          <g {...block('addb')}>
            <polygon points={adder(640, 16, 40, 56)} />
            <text x={666} y={48} className="dp-title" textAnchor="middle">Add</text>
          </g>
          <g {...block('pcmux')}>
            <rect x={760} y={28} width={22} height={70} rx={11} />
            <text x={771} y={48} className="dp-mux-in" textAnchor="middle">1</text>
            <text x={771} y={86} className="dp-mux-in" textAnchor="middle">0</text>
          </g>
          <g {...block('and')}>
            <path d="M700 112 H712 A16 16 0 0 1 712 144 H700 Z" />
          </g>
          <g {...block('ctrl')}>
            <ellipse cx={300} cy={170} rx={36} ry={56} />
            <text x={300} y={174} className="dp-title" textAnchor="middle">Control</text>
          </g>
          <g {...block('regs')}>
            <rect x={320} y={250} width={120} height={150} rx={4} />
            <text x={325} y={273} className="dp-pin">Read register 1</text>
            <text x={325} y={303} className="dp-pin">Read register 2</text>
            <text x={325} y={333} className="dp-pin">Write register</text>
            <text x={325} y={375} className="dp-pin">Write data</text>
            <text x={435} y={289} className="dp-pin" textAnchor="end">Read data 1</text>
            <text x={435} y={356} className="dp-pin" textAnchor="end">Read data 2</text>
            {regNote && (
              <text x={380} y={394} className="dp-note" textAnchor="middle">
                {regNote}
              </text>
            )}
          </g>
          <text x={380} y={414} className="dp-caption" textAnchor="middle">Registers</text>
          <g {...block('immgen')}>
            <ellipse cx={380} cy={470} rx={34} ry={18} />
            <text x={380} y={474} className="dp-title" textAnchor="middle">Imm Gen</text>
          </g>
          <g {...block('alusrc')}>
            <rect x={490} y={300} width={22} height={90} rx={11} />
            <text x={501} y={326} className="dp-mux-in" textAnchor="middle">0</text>
            <text x={501} y={372} className="dp-mux-in" textAnchor="middle">1</text>
          </g>
          <g {...block('alu')}>
            <polygon points="560,258 620,293 620,363 560,398 560,343 572,328 560,313" />
            <text x={592} y={334} className="dp-title" textAnchor="middle">ALU</text>
            <text x={616} y={304} className="dp-pin" textAnchor="end">Zero</text>
            <text x={616} y={356} className="dp-pin" textAnchor="end">result</text>
          </g>
          <g {...block('aluctl')}>
            <ellipse cx={590} cy={470} rx={34} ry={18} />
            <text x={590} y={468} className="dp-small" textAnchor="middle">ALU</text>
            <text x={590} y={479} className="dp-small" textAnchor="middle">control</text>
          </g>
          <g {...block('dmem')}>
            <rect x={680} y={260} width={120} height={150} rx={4} />
            <text x={740} y={296} className="dp-title" textAnchor="middle">Data memory</text>
            <text x={685} y={342} className="dp-pin">Address</text>
            <text x={685} y={382} className="dp-pin">Write data</text>
            <text x={795} y={319} className="dp-pin" textAnchor="end">Read data</text>
            {memNote && (
              <text x={740} y={402} className="dp-note" textAnchor="middle">
                {memNote}
              </text>
            )}
          </g>
          <g {...block('wbmux')}>
            <rect x={850} y={300} width={22} height={90} rx={11} />
            <text x={861} y={326} className="dp-mux-in" textAnchor="middle">1</text>
            <text x={861} y={372} className="dp-mux-in" textAnchor="middle">0</text>
          </g>

          {/* Verdiene på ledningene */}
          {values && (
            <g className="dp-pills">
              {(Object.keys(W) as Wire[]).map((w) => {
                const p = W[w].pill
                const v = val[w]
                if (!p || v === null || v === undefined || !on(w)) return null
                return <Pill key={w} at={p} text={v} unknown={v === '?'} />
              })}
            </g>
          )}

          {/* Kontrollsignalene: navn ved kontrollenheten og verdien ved delen de styrer. */}
          <g className={`dp-ctl-labels${ctlVisible ? '' : ' is-hidden'}`}>
            {(Object.keys(C) as CtlId[]).map((id) => {
              const c = C[id]
              const v = ctlValue(id)
              const wide = v.length > 1
              return (
                <g key={id}>
                  <text x={c.name[0]} y={c.name[1]} className="dp-ctl-name">
                    {id}
                  </text>
                  <g className={`dp-badge ${ctlClass(id)}${isWrong(id) ? ' is-wrong' : ''}`} transform={`translate(${c.badge[0]} ${c.badge[1]})`}>
                    <rect x={wide ? -12 : -8} y={-8} width={wide ? 24 : 16} height={16} rx={8} />
                    <text y={3.6} textAnchor="middle">
                      {v}
                    </text>
                  </g>
                </g>
              )
            })}
          </g>
        </svg>
      </div>
      <figcaption className="dp-caption-bar" aria-live="polite">
        {hover ? blockInfo[hover] : 'Hold over en del av figuren for å se hva den gjør. Blå ledninger brukes av instruksjonen, og oransje er kontrollsignalene.'}
      </figcaption>
    </figure>
  )
}

function Pill({ at, text, unknown }: { at: Pt; text: string; unknown?: boolean }) {
  const w = text.length * 5.7 + 10
  return (
    <g className={`dp-pill${unknown ? ' is-unknown' : ''}`} transform={`translate(${at[0]} ${at[1]})`}>
      <rect x={-w / 2} y={-8} width={w} height={16} rx={4} />
      <text y={3.4} textAnchor="middle">
        {text}
      </text>
    </g>
  )
}
