import { Arrow, Axis, Diagram, Dot, Ground, Label, Passive, Pole, Sub, Supply, Terminal, Transistor, Wire, Zero, accent, accent2, muted } from './parts'

function Bias({ mode }: { mode: 'emitter' | 'collector' | 'fixed' }) {
  const follower = mode === 'collector'
  const fixed = mode === 'fixed'
  const outputY = follower ? 164 : 100

  return <Diagram width={320} height={256}>
    <Wire d="M108 48H180M180 28V48M108 48V56M108 104V128H136M24 128H32M80 128H108" />
    <Supply x={180} y={24}>V<Sub>CC</Sub></Supply>
    <Passive x={108} y={80} kind="R" vertical label={<>R<Sub>{fixed ? 'B' : '1'}</Sub></>} />
    <Passive x={56} y={128} kind="C" />
    <Terminal x={20} y={128} /><Dot x={108} y={128} />
    <Transistor x={168} y={128} kind="npn" />
    {follower ? <Wire d="M180 48V100" /> : <>
      <Wire d="M180 48V52" />
      <Passive x={180} y={76} kind="R" vertical label={<>R<Sub>C</Sub></>} />
    </>}
    <Wire d={`M180 ${outputY}H220M228 ${outputY}H240M288 ${outputY}H300`} />
    <Dot x={180} y={outputY} /><Terminal x={224} y={outputY} /><Terminal x={304} y={outputY} />
    <Passive x={264} y={outputY} kind="C" />
    {fixed ? <Wire d="M180 156V224" /> : <>
      <Wire d="M108 128V168M108 216V224H180V216M180 156V168" />
      <Passive x={108} y={192} kind="R" vertical label={<>R<Sub>2</Sub></>} />
      <Passive x={180} y={192} kind="R" vertical label={<>R<Sub>E</Sub></>} />
    </>}
    <Ground x={fixed ? 180 : 144} y={224} />
  </Diagram>
}

export const Figure1 = () => <Bias mode="emitter" />
export const Figure2 = () => <Bias mode="collector" />
export const Figure3 = () => <Bias mode="fixed" />

export function Figure4() {
  return <Diagram width={352} height={170}>
    <Axis x={176} y={120} left={172} right={172} up={0} />
    <Wire d="M6 120Q76 -12 146 120M206 120Q276 -12 346 120" color={accent2} />
    <Wire d="M106 120Q176 -12 246 120" color={accent} />
    <Wire d="M106 94H146M206 94H246M106 89V120M146 89V120M206 89V120M246 89V120" color={muted} dashed />
    <Wire d="M176 50H246M176 45V55M246 45V55" />
    <Label x={211} y={36} anchor="middle">B</Label>
    <Label x={176} y={138} anchor="middle">0</Label>
    <Label x={76} y={138} anchor="middle">−f<Sub>s</Sub></Label>
    <Label x={276} y={138} anchor="middle">f<Sub>s</Sub></Label>
    <Wire d="M226 100V128" />
    <Label x={226} y={156} anchor="middle">f<Sub>s</Sub>/2</Label>
    <Wire d="M226 132V144" color={muted} dashed />
    <Label x={337} y={138}>f</Label>
    <Label x={268} y={26}>Overlapp</Label>
    <Wire d="M306 38 246 91" /><Arrow x={246} y={91} angle={138} />
  </Diagram>
}

export function SeriesRlc({ order, tap, namedSignals = false }: {
  order: 'RLC' | 'LCR' | 'RCL'; tap: 1 | 2; namedSignals?: boolean
}) {
  const tapY = tap === 1 ? 80 : 144
  return <>
    <Wire d={`M52 16H132M132 16V24M132 72V88M132 136V152M132 200V208M52 208H212M132 ${tapY}H212`} />
    {[48, 112, 176].map((y, i) => {
      const kind = order[i] as 'R' | 'L' | 'C'
      return <Passive key={y} x={132} y={y} vertical kind={kind} label={kind} />
    })}
    <Dot x={132} y={tapY} /><Dot x={132} y={208} />
    <PortPair x={52} top={16} bottom={208} label={namedSignals ? 'x(t)' : <>V<Sub>1</Sub></>} polarity={!namedSignals} />
    <PortPair x={212} top={tapY} bottom={208} label={namedSignals ? 'y(t)' : <>V<Sub>2</Sub></>} polarity={!namedSignals} />
  </>
}

export function PortPair({ x, top, bottom, label, polarity = true }: {
  x: number; top: number; bottom: number; label: React.ReactNode; polarity?: boolean
}) {
  const middle = (top + bottom) / 2
  return <>
    <Dot x={x} y={top} /><Dot x={x} y={bottom} />
    {polarity && <><Label x={x} y={middle - 20} anchor="middle">+</Label>
      <Label x={x} y={middle + 20} anchor="middle">−</Label></>}
    <Label x={x} y={middle} anchor="middle" color={accent}>{label}</Label>
  </>
}

export const Figure5 = () => <Diagram width={264} height={224}><SeriesRlc order="RLC" tap={2} /></Diagram>
export const Figure6 = () => <Diagram width={264} height={224}><SeriesRlc order="LCR" tap={2} /></Diagram>
export const Figure7 = () => <Diagram width={264} height={224}><SeriesRlc order="RLC" tap={1} /></Diagram>
export const Figure8 = () => <Diagram width={264} height={224}><SeriesRlc order="RCL" tap={2} /></Diagram>

export function Figure9() {
  return <Diagram width={280} height={224}>
    <Wire d="M44 16H136V32M136 80V112M104 128V112H168V128M136 100H232M104 176V192H168V176M136 192V208M44 208H232" />
    <Passive x={136} y={56} vertical kind="R" label="R" />
    <Passive x={104} y={152} vertical kind="L" label="L" />
    <Passive x={168} y={152} vertical kind="C" label="C" />
    {[100, 112, 192, 208].map((y) => <Dot key={y} x={136} y={y} />)}
    <PortPair x={44} top={16} bottom={208} label={<>V<Sub>1</Sub></>} />
    <PortPair x={232} top={100} bottom={208} label={<>V<Sub>2</Sub></>} />
  </Diagram>
}

export function Figure11() {
  return <Diagram width={440} height={240}>
    <Axis x={108} y={88} left={92} right={96} up={60} down={12} />
    <Wire d="M20 88H36V56H60V88H108V56H132V88H156V56H180V88" color={accent} />
    <Label x={124} y={30}>x(t)</Label><Label x={185} y={51}>…</Label><Label x={202} y={105}>t</Label>
    <Wire d="M16 168H88M144 168H204" />
    <Arrow x={88} y={168} /><Arrow x={204} y={168} />
    <rect x="88" y="144" width="56" height="48" />
    <Label x={116} y={168} anchor="middle">H</Label>
    <Label x={16} y={150}>x(t)</Label><Label x={166} y={150}>y(t)</Label>
    <g transform="translate(192 8)"><SeriesRlc order="RLC" tap={2} namedSignals /></g>
  </Diagram>
}

export function Figure12() {
  return <Diagram width={324} height={250}>
    {[92, 212].map((y, i) => <g key={y}>
      <Axis x={160} y={y} left={140} right={140} up={76} />
      <Wire d={i === 0 ? 'M120 92V36H200V92' : 'M28 156H120V212M200 212V156H284'} color={accent} />
      <Label x={120} y={y + 21} anchor="middle">−f<Sub>g</Sub></Label>
      <Label x={160} y={y + 21} anchor="middle">0</Label>
      <Label x={200} y={y + 21} anchor="middle">f<Sub>g</Sub></Label>
      <Label x={296} y={y + 21}>f</Label>
    </g>)}
  </Diagram>
}

export function PolePlot({ notch = false }: { notch?: boolean }) {
  return <Diagram width={320} height={220}>
    <Wire d={notch
      ? 'M30 110H276M154 20V40M154 52V168M154 180V200'
      : 'M30 110H148M160 110H276M154 20V104M154 116V200'} />
    <Arrow x={276} y={110} /><Arrow x={154} y={20} angle={-90} />
    <Label x={169} y={24}>Im</Label><Label x={278} y={128}>Re</Label>
    {notch ? <>
      <Wire d="M148 46.3a64 64 0 0 0 0 127.4" dashed color={muted} />
      <Pole x={122} y={54.6} /><Pole x={122} y={165.4} />
      <Zero x={154} y={46} /><Zero x={154} y={174} />
      <Label x={168} y={46}>jω<Sub>0</Sub></Label><Label x={168} y={174}>−jω<Sub>0</Sub></Label>
    </> : <>
      <Zero x={154} y={110} />
      <Pole x={114} y={52} /><Pole x={114} y={168} />
    </>}
  </Diagram>
}

export const Figure13 = () => <PolePlot />
export const Figure14 = () => <PolePlot notch />
