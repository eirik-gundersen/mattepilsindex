import { And, Arrow, Diagram, Dot, FlipFlop, Label, Wire, Xor, accent } from './parts'

export function Figure15() {
  return <Diagram width={410} height={300}>
    <Wire d="M20 112H104V82H110M34 112V182H42M154 70H196M86 190H94V198H110M154 190H188V174H196" />
    <Wire d="M274 102H282V34H92V70H110M92 70V174H104V182H110" />
    <Wire d="M274 174H294V20H78V58H110M294 174V248H28V198H42" />
    <Wire d="M274 70H310V112H326M274 206H310V128H326M370 120H382" />
    <Wire d="M50 272H170V102H196M170 206H196" />
    <Dot x={34} y={112} /><Dot x={92} y={70} /><Dot x={294} y={174} /><Dot x={170} y={206} />
    <And x={110} y={70} three /><And x={110} y={190} /><Xor x={42} y={190} />
    <FlipFlop x={196} y={86} name="A" /><FlipFlop x={196} y={190} name="B" />
    <And x={326} y={120} />
    <Label x={8} y={112}>X</Label><Label x={10} y={272}>CLK</Label><Label x={389} y={120}>Z</Label>
  </Diagram>
}

const transitions = [
  { d: 'M62 185C78 170 103 170 119 185', x: 119, y: 185, angle: 43, labelX: 90, labelY: 161, value: 1 },
  { d: 'M151 185C168 170 192 170 209 185', x: 209, y: 185, angle: 42, labelX: 180, labelY: 161, value: 0 },
  { d: 'M241 185C258 170 282 170 299 185', x: 299, y: 185, angle: 42, labelX: 270, labelY: 161, value: 1 },
  { d: 'M299 227C283 243 257 243 241 227', x: 241, y: 227, angle: -135, labelX: 269, labelY: 253, value: 0 },
  { d: 'M42 233C20 267 75 273 59 228', x: 59, y: 228, angle: -110, labelX: 47, labelY: 278, value: 0 },
  { d: 'M116 226C92 252 126 276 128 232', x: 128, y: 232, angle: -87, labelX: 111, labelY: 278, value: 1 },
  { d: 'M213 182C191 92 80 92 58 181', x: 58, y: 181, angle: 104, labelX: 135, labelY: 105, value: 0 },
  { d: 'M320 233C294 322 168 327 144 232', x: 144, y: 232, angle: -104, labelX: 239, labelY: 317, value: 1 },
]

export function Figure20() {
  return <Diagram width={360} height={338}>
    <rect x="122" y="16" width="116" height="68" />
    <Wire d="M83 50H122M238 50H277" /><Arrow x={122} y={50} /><Arrow x={277} y={50} />
    <Label x={67} y={50}>X</Label><Label x={283} y={50}>Z</Label>
    <Label x={180} y={50} anchor="middle">?</Label>
    {['A', 'B', 'C', 'D'].map((name, i) => {
      const x = 45 + 90 * i
      return <g key={name}>
        <circle cx={x} cy="206" r="27" />
        <Label x={x} y={196} anchor="middle">{name}</Label>
        <Label x={x} y={215} anchor="middle" color={accent}>Z={i === 3 ? 1 : 0}</Label>
      </g>
    })}
    {transitions.map(({ d, x, y, angle, labelX, labelY, value }) => <g key={d}>
      <Wire d={d} /><Arrow x={x} y={y} angle={angle} />
      <Label x={labelX} y={labelY} anchor="middle">X={value}</Label>
    </g>)}
  </Diagram>
}
