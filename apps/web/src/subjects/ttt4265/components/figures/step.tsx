import { Axis, Diagram, Ground, Label, OpAmp, Passive, Sub, Terminal, Wire, Dot, accent, muted } from './parts'

const responses = [
  { name: 'Sprang', signal: '1', response: () => 1 },
  { name: 'a', signal: '2', response: (t: number) => {
    const frequency = 2 * Math.PI * 7
    const decay = frequency * Math.log(1 / 0.16) / Math.PI
    return 1 - Math.exp(-decay * t) * (Math.cos(frequency * t) + decay / frequency * Math.sin(frequency * t))
  } },
  { name: 'b', signal: '2', response: (t: number) => 0.74 * (t / 0.1) * Math.exp(1 - t / 0.1) },
  { name: 'c', signal: '2', response: (t: number) => Math.exp(-t / 0.095) },
  { name: 'd', signal: '2', response: (t: number) => {
    const frequency = 2 * Math.PI * 4
    const decay = frequency * Math.log(1 / 0.44) / Math.PI
    return Math.exp(-decay * t) * (Math.cos(frequency * t) - decay / frequency * Math.sin(frequency * t))
  } },
]

function Plot({ name, signal, response, y }: typeof responses[number] & { y: number }) {
  const zero = 92
  const scale = 66
  const xAt = (t: number) => 48 + 196 * t
  const samples = Array.from({ length: 181 }, (_, i) => {
    const elapsed = 0.9 * i / 180
    return `L${xAt(elapsed + 0.1).toFixed(2)} ${(zero - scale * response(elapsed)).toFixed(2)}`
  }).join('')
  return <g transform={`translate(0 ${y})`}>
    <Axis x={48} y={zero} left={0} right={206} up={82} down={name === 'd' ? 38 : 0} />
    <Wire d={`M48 ${zero - scale}H244`} color={muted} dashed />
    <Wire d={`M48 ${zero}H${xAt(0.1)}${samples}`} color={accent} />
    <Label x={30} y={zero - scale}>1</Label><Label x={30} y={zero}>0</Label>
    {name === 'd' && <Label x={6} y={zero + scale / 2}>−0,5</Label>}
    <Label x={name === 'd' ? 52 : 67.6} y={zero + 17} anchor={name === 'd' ? 'start' : 'middle'}>0,1</Label>
    <Label x={244} y={zero + 17} anchor="middle">1</Label>
    <Label x={200} y={zero + 17} anchor="middle">t [s]</Label>
    <Label x={2} y={8}>{name === 'Sprang' ? 'Inn' : name}</Label>
    <Label x={244} y={8} anchor="end">V<Sub>{signal}</Sub>(t)</Label>
  </g>
}

function Filter({ y, number, series, shunt }: { y: number; number: number; series: 'LC' | 'C' | 'RL'; shunt: 'R' | 'C' }) {
  return <g transform={`translate(340 ${y})`}>
    <Terminal x={20} y={32} /><Terminal x={182} y={32} />
    <Wire d={series.length === 1 ? 'M24 32H66M114 32H178' : 'M24 32H38M86 32H94M142 32H178'} />
    {series.length === 1 ? <Passive x={90} y={32} kind="C" label="C" /> : <>
      <Passive x={62} y={32} kind={series === 'LC' ? 'L' : 'R'} label={series[0]} />
      <Passive x={118} y={32} kind={series === 'LC' ? 'C' : 'L'} label={series[1]} />
    </>}
    <Passive x={151} y={62} kind={shunt} vertical label={shunt} />
    <Wire d="M151 32V38M151 86V88" /><Dot x={151} y={32} /><Ground x={151} y={88} />
    <Label x={10} y={10}>V<Sub>1</Sub>(t)</Label><Label x={201} y={10} anchor="end">V<Sub>2</Sub>(t)</Label>
    <Label x={40} y={75}>{number}</Label>
  </g>
}

function SallenKey() {
  return <g transform="translate(262 440)">
    <Terminal x={50} y={79} /><Terminal x={360} y={93} />
    <Wire d="M54 79H72M120 79H148M196 79H232M134 79V25H210M258 25H326V93M316 93H356M232 107H228V174H326V93M210 79V92M210 140V146" />
    <Passive x={96} y={79} kind="C" label={<>C<Sub>1</Sub></>} />
    <Passive x={172} y={79} kind="C" label={<>C<Sub>2</Sub></>} />
    <Passive x={234} y={25} kind="R" label={<>R<Sub>1</Sub></>} />
    <Passive x={210} y={116} kind="R" vertical />
    <Label x={198} y={116} anchor="end">R<Sub>2</Sub></Label>
    <Ground x={210} y={146} />
    <OpAmp x={272} y={93} />
    <Dot x={134} y={79} /><Dot x={210} y={79} /><Dot x={326} y={93} />
    <Label x={20} y={58}>V<Sub>1</Sub>(t)</Label><Label x={372} y={71} anchor="end">V<Sub>2</Sub>(t)</Label>
    <Label x={30} y={120}>4</Label>
  </g>
}

// Kretsene står ikke ved siden av «sin» sprangrespons: koblingen er oppgaven.
export function Figure10() {
  return <Diagram width={640} height={690}>
    {responses.map((plot, i) => <Plot key={plot.name} {...plot} y={10 + 132 * i} />)}
    <Filter y={20} number={1} series="LC" shunt="R" />
    <Filter y={160} number={2} series="C" shunt="R" />
    <Filter y={300} number={3} series="RL" shunt="C" />
    <SallenKey />
  </Diagram>
}
