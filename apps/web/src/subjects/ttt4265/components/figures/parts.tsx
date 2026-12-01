import type { ReactNode } from 'react'

export const accent = 'var(--fig-accent, currentColor)'
export const accent2 = 'var(--fig-accent-2, currentColor)'
export const muted = 'var(--fig-muted, currentColor)'

type Point = { x: number; y: number }

export function Diagram({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${width} ${height}`} width="100%"
    fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
    fontFamily="system-ui, sans-serif" fontSize="16" aria-hidden="true">{children}</svg>
}

export function Label({ x, y, children, anchor = 'start', color = 'currentColor' }: Point & {
  children: ReactNode; anchor?: 'start' | 'middle' | 'end'; color?: string
}) {
  return <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fill={color} stroke="none">{children}</text>
}

export function Sub({ children }: { children: ReactNode }) {
  return <tspan baselineShift="sub" fontSize="0.75em">{children}</tspan>
}

export function Wire({ d, color = 'currentColor', dashed = false }: { d: string; color?: string; dashed?: boolean }) {
  return <path d={d} stroke={color} strokeDasharray={dashed ? '5 5' : undefined} />
}

export function Dot({ x, y }: Point) {
  return <circle cx={x} cy={y} r="3" fill="currentColor" stroke="none" />
}

export function Terminal({ x, y }: Point) {
  return <circle cx={x} cy={y} r="3.5" />
}

export function Arrow({ x, y, angle = 0, color = 'currentColor' }: Point & { angle?: number; color?: string }) {
  return <path d="M0 0 -9 -4 -9 4Z" transform={`translate(${x} ${y}) rotate(${angle})`}
    fill={color} stroke="none" />
}

// Passive components connect at x ± 24, or y ± 24 when vertical.
export function Passive({ x, y, kind, vertical = false, label }: Point & {
  kind: 'R' | 'C' | 'L'; vertical?: boolean; label?: ReactNode
}) {
  const shape = {
    R: 'M-24 0H-16V-7H16V7H-16V0M16 0H24',
    C: 'M-24 0H-5M-5 -12V12M5 -12V12M5 0H24',
    L: 'M-24 0H-18a6 6 0 0 1 12 0a6 6 0 0 1 12 0a6 6 0 0 1 12 0H24',
  }[kind]
  return <>
    <path d={shape} transform={`translate(${x} ${y}) rotate(${vertical ? 90 : 0})`} />
    {label && <Label x={x + (vertical ? 16 : 0)} y={y - (vertical ? 0 : 25)}
      anchor={vertical ? 'start' : 'middle'}>{label}</Label>}
  </>
}

export function Ground({ x, y }: Point) {
  return <path d="M0 0v7m-12 0h24m-20 5h16m-12 5h8" transform={`translate(${x} ${y})`} />
}

export function Supply({ x, y, children, below = false }: Point & { children: ReactNode; below?: boolean }) {
  return <><Terminal x={x} y={y} /><Label x={x + 9} y={y + (below ? 2 : -3)}>{children}</Label></>
}

// Base/gate (-32, 0), upper/lower terminals (12, ±28), before mirroring.
export function Transistor({ x, y, kind, mirror = false }: Point & {
  kind: 'npn' | 'pnp' | 'nmos' | 'pmos'; mirror?: boolean
}) {
  const mos = kind === 'nmos' || kind === 'pmos'
  const upperSource = kind === 'pmos'
  return <g transform={`translate(${x} ${y}) scale(${mirror ? -1 : 1} 1)`}>
    {mos ? <>
      <Wire d="M-32 0H-16M-16 -12V12M-10 -12V12M-10 -10H12V-28M-10 10H12V28" />
      <Arrow x={upperSource ? -10 : 10} y={upperSource ? -10 : 10} angle={upperSource ? 180 : 0} />
    </> : <>
      <Wire d="M-32 0H-10M-10 -13V13M-10 -6 12 -22V-28M-10 6 12 22V28" />
      {kind === 'npn' ? <Arrow x={10} y={20.5} angle={36} /> : <Arrow x={-7} y={-8.2} angle={144} />}
    </>}
  </g>
}

// Inputs (-40, ±14), supply pins (0, ±36), output (44, 0).
export function OpAmp({ x, y, power = false, minusOnTop = false }: Point & { power?: boolean; minusOnTop?: boolean }) {
  return <g transform={`translate(${x} ${y})`}>
    <Wire d="M-40 -14H-28M-40 14H-28M-28 -34V34L36 0ZM36 0H44" />
    <Label x={-19} y={-14}>{minusOnTop ? '−' : '+'}</Label>
    <Label x={-19} y={14}>{minusOnTop ? '+' : '−'}</Label>
    {power && <Wire d="M0 -36V-19M0 19V36" />}
  </g>
}

// Terminals (0, ±24).
export function CurrentSource({ x, y }: Point) {
  return <g transform={`translate(${x} ${y})`}>
    <Wire d="M0 -24V-13M0 13V24M0 -7V7" />
    <circle r="13" /><Arrow x={0} y={8} angle={90} />
  </g>
}

// Inputs (0, ±8) or (0, −12/0/12), output (44, 0).
export function And({ x, y, three = false }: Point & { three?: boolean }) {
  const inputs = three ? [-12, 0, 12] : [-8, 8]
  return <g transform={`translate(${x} ${y})`}>
    <Wire d="M8 -19H21a19 19 0 0 1 0 38H8ZM40 0H44" />
    {inputs.map((pin) => <Wire key={pin} d={`M0 ${pin}h8`} />)}
  </g>
}

// Inputs (0, ±8), output (44, 0).
export function Xor({ x, y }: Point) {
  return <g transform={`translate(${x} ${y})`}>
    <Wire d="M8 -19Q24 0 8 19Q30 19 42 0Q30 -19 8 -19ZM3 -19Q18 0 3 19M0 -8H9M0 8H9M42 0H44" />
  </g>
}

// D and CLK (0, −16/+16), Q and inverted Q (78, −16/+16).
export function FlipFlop({ x, y, name }: Point & { name: string }) {
  return <g transform={`translate(${x} ${y})`}>
    <rect x="0" y="-31" width="78" height="62" />
    <Wire d="M0 10l7 6-7 6M53 5h11" />
    <Label x={7} y={-16}>D<Sub>{name}</Sub></Label>
    <Label x={39} y={0} anchor="middle">FF<Sub>{name}</Sub></Label>
    <Label x={53} y={-16}>Q<Sub>{name}</Sub></Label>
    <Label x={53} y={16}>Q<Sub>{name}</Sub></Label>
  </g>
}

export function Axis({ x, y, left, right, up, down = 0 }: Point & {
  left: number; right: number; up: number; down?: number
}) {
  return <>
    <Wire d={`M${x - left} ${y}H${x + right}M${x} ${y + down}V${y - up}`} />
    <Arrow x={x + right} y={y} />
    {up > 0 && <Arrow x={x} y={y - up} angle={-90} />}
  </>
}

export function Pole({ x, y }: Point) {
  return <path d="M-5 -5 5 5M5 -5-5 5" stroke={accent} transform={`translate(${x} ${y})`} />
}

export function Zero({ x, y }: Point) {
  return <circle cx={x} cy={y} r="6" stroke={accent2} fill="var(--fig-bg, transparent)" />
}
