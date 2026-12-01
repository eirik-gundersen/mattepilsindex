import { CurrentSource, Diagram, Dot, Ground, Label, OpAmp, Passive, Sub, Supply, Transistor, Wire, accent } from './parts'
import { PortPair } from './passive'

export function Figure16() {
  return <Diagram width={280} height={150}>
    <OpAmp x={140} y={75} power />
    <Wire d="M76 61H100M76 89H100M140 27V39M140 111V123M184 75H206" />
    <Dot x={76} y={61} /><Dot x={76} y={89} /><Dot x={206} y={75} />
    <Supply x={140} y={23}>V⁺</Supply>
    <Supply x={140} y={127} below>V⁻</Supply>
    <Label x={66} y={61} anchor="end" color={accent}>v⁺</Label>
    <Label x={66} y={89} anchor="end" color={accent}>v⁻</Label>
    <Label x={218} y={75} color={accent}>v<Sub>D</Sub>⁺</Label>
  </Diagram>
}

function Differential({ load, follower = false }: { load: 'resistors' | 'pmos' | 'pnp'; follower?: boolean }) {
  const bipolar = load === 'pnp'
  const input = bipolar ? 'npn' : 'nmos'
  const output = bipolar ? 'C' : 'D'

  return <>
    <Wire d={`M80 40H${follower ? 268 : 194}M116 27V40M20 146H36M204 146H216M80 174V188H160V174M120 188V196M120 244V252`} />
    <Supply x={116} y={23}>V⁺</Supply>
    <Supply x={120} y={256} below>V⁻</Supply>
    <Dot x={120} y={188} />
    <CurrentSource x={120} y={220} />
    <Label x={141} y={220} color={accent}>I<Sub>0</Sub></Label>
    <Dot x={20} y={146} /><Dot x={216} y={146} />
    <Label x={16} y={127} color={accent}>v⁺</Label>
    <Label x={211} y={166} color={accent}>v⁻</Label>
    <Transistor x={68} y={146} kind={input} />
    <Transistor x={172} y={146} kind={input} mirror />
    {!bipolar && <>
      <Label x={64} y={168} anchor="end">Q<Sub>1</Sub></Label>
      <Label x={176} y={168}>Q<Sub>2</Sub></Label>
    </>}
    {load === 'resistors' ? <>
      <Wire d="M80 40V44M160 40V44M80 92V118M160 92V118M52 103H80M160 103H188" />
      <Passive x={80} y={68} vertical kind="R" label={<>R<Sub>D</Sub></>} />
      <Passive x={160} y={68} vertical kind="R" label={<>R<Sub>D</Sub></>} />
      <Dot x={52} y={103} /><Dot x={80} y={103} /><Dot x={160} y={103} /><Dot x={188} y={103} />
      <Label x={47} y={103} anchor="end" color={accent}>v<Sub>D</Sub>⁻</Label>
      <Label x={195} y={103} color={accent}>v<Sub>D</Sub>⁺</Label>
    </> : <>
      <Wire d={`M80 40V46M160 40V46M80 102V118M160 102V118M124 74H116V110H80M160 110H${follower ? 224 : 198}`} />
      <Transistor x={92} y={74} kind={load} mirror />
      <Transistor x={148} y={74} kind={load} />
      {!bipolar && <>
        <Label x={68} y={78} anchor="end">Q<Sub>3</Sub></Label>
        <Label x={174} y={78}>Q<Sub>4</Sub></Label>
      </>}
      <Dot x={80} y={110} /><Dot x={116} y={74} /><Dot x={160} y={110} />
      {!follower && <><Dot x={198} y={110} />
        <Label x={206} y={110} color={accent}>v<Sub>{output}</Sub>⁺</Label></>}
    </>}
    {follower && <>
      <Transistor x={256} y={110} kind="nmos" />
      <Wire d="M268 40V82M268 138V168M268 150H308M268 216V240H120" />
      <Passive x={268} y={192} vertical kind="R" label={<>R<Sub>S</Sub></>} />
      <Dot x={120} y={240} />
      <Dot x={160} y={40} /><Dot x={268} y={150} /><Dot x={308} y={150} />
      <Label x={280} y={110}>Q<Sub>5</Sub></Label>
      <Label x={316} y={150} color={accent}>v<Sub>0</Sub></Label>
    </>}
  </>
}

export function Figure17() {
  return <Diagram width={480} height={276}>
    <Differential load="resistors" />
    <g transform="translate(240 0)"><Differential load="pmos" /></g>
  </Diagram>
}

export function Figure18() {
  return <Diagram width={352} height={276}><Differential load="pmos" follower /></Diagram>
}

export function Figure19() {
  return <Diagram width={320} height={442}>
    <g transform="translate(33 0)"><Differential load="pnp" /></g>
    <Label x={24} y={50}>A</Label><Label x={24} y={296}>B</Label>
    <OpAmp x={184} y={375} minusOnTop />
    <Dot x={290} y={375} />
    <Wire d="M24 361H52M100 361H144M124 361V308H160M208 308H248V375M228 375H290M144 389H132V411" />
    <Passive x={76} y={361} kind="R" label={<>R<Sub>1</Sub></>} />
    <Passive x={184} y={308} kind="R" label={<>R<Sub>2</Sub></>} />
    <Dot x={124} y={361} /><Dot x={248} y={375} />
    <Ground x={132} y={411} />
    <Label x={24} y={339} color={accent}>v<Sub>1</Sub></Label>
    <Label x={290} y={353} color={accent}>v<Sub>2</Sub></Label>
  </Diagram>
}

export function Figure21() {
  return <Diagram width={340} height={184}>
    <rect x="72" y="12" width="198" height="160" strokeDasharray="3 4" />
    <Wire d="M24 42H116V66M116 114V142H24M316 42H260M212 42H182V70M182 110V142H316" />
    <Passive x={116} y={90} vertical kind="R" label={<>R<Sub>i</Sub></>} />
    <Passive x={236} y={42} kind="R" />
    <Label x={236} y={62} anchor="middle">R<Sub>o</Sub></Label>
    <Wire d="M182 70l20 20-20 20-20-20Z" />
    <Label x={182} y={84} anchor="middle">+</Label>
    <Label x={182} y={98} anchor="middle">−</Label>
    <Label x={210} y={90}>f(v<Sub>1</Sub>)</Label>
    <PortPair x={24} top={42} bottom={142} label={<>v<Sub>1</Sub></>} />
    <PortPair x={316} top={42} bottom={142} label={<>v<Sub>2</Sub></>} />
  </Diagram>
}
