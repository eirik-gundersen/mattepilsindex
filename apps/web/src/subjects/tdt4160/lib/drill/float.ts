import { int, type Rand } from './rand'

export type FloatTask = { value: number; hex: string; text: string }

function floatView(): DataView {
  return new DataView(new ArrayBuffer(4))
}

function floatWord(hex: string): number | null {
  const digits = hex.replace(/\s/g, '').replace(/^0x/i, '')
  return /^[0-9a-f]{8}$/i.test(digits) ? Number.parseInt(digits, 16) : null
}

export function hexToFloat(hex: string): number | null {
  const word = floatWord(hex)
  if (word === null) return null
  const view = floatView()
  view.setUint32(0, word)
  return view.getFloat32(0)
}

export function floatToHex(n: number): string {
  const view = floatView()
  view.setFloat32(0, n)
  return '0x' + view.getUint32(0).toString(16).toUpperCase().padStart(8, '0')
}

export function parseDecimal(s: string): number | null {
  const input = s.trim().replace(',', '.')
  if (!/^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:e[+-]?[0-9]+)?$/i.test(input)) return null
  const value = Number(input)
  return Number.isFinite(value) ? value : null
}

function decimal(n: number): string {
  return Object.is(n, -0) ? '-0' : String(n).replace('.', ',')
}

function texDecimal(n: number): string {
  const [mantissa, exponent] = decimal(n).split('e')
  const value = mantissa.replace(',', '{,}')
  return exponent === undefined ? value : String.raw`${value}\cdot 10^{${Number(exponent)}}`
}

export function randomFloat(rand: Rand): FloatTask {
  const sign = rand() < 0.5 ? -1 : 1
  const exponent = int(rand, -4, 8)
  const fraction = int(rand, 0, 31) / 32
  const value = sign * (1 + fraction) * 2 ** exponent
  return { value, hex: floatToHex(value), text: decimal(value) }
}

function floatParts(word: number) {
  const binary = word.toString(2).padStart(32, '0')
  const sign = Number(binary[0])
  const expBits = binary.slice(1, 9)
  const fracBits = binary.slice(9)
  const exponent = Number.parseInt(expBits, 2)
  const fraction = Number.parseInt(fracBits, 2) / 2 ** 23
  return { sign, expBits, fracBits, exponent, fraction }
}

function fractionSum(bits: string): string {
  const terms: string[] = []
  for (let i = 0; i < bits.length; i++) {
    if (bits[i] === '1') terms.push(`2^{-${i + 1}}`)
  }
  return terms.join(' + ') || '0'
}

export function explainHexToFloat(hex: string): string[] {
  const word = floatWord(hex)
  if (word === null) return ['Oppgi åtte heksadesimale sifre.']
  const value = hexToFloat(hex)!
  const { sign, expBits, fracBits, exponent, fraction } = floatParts(word)
  const steps = [
    `Konverter hvert heksadesimale siffer til fire bit. Del ordet i fortegn, eksponent og brøkdel: \`${sign}\` \`${expBits}\` \`${fracBits}\`.`,
    `Fortegnsbitet \`${sign}\` gir faktoren $(-1)^${sign} = ${sign ? '-1' : '1'}$.`,
  ]
  if (exponent === 255) {
    steps.push(fraction === 0
      ? `Eksponenten består av enere og brøkdelen er null. Det gir $${sign ? '-' : '+'}\\infty$.`
      : 'Eksponenten består av enere og brøkdelen er ulik null. Det gir NaN.')
    return steps
  }
  const hidden = exponent === 0 ? 0 : 1
  const power = (exponent || 1) - 127
  steps.push(exponent === 0
    ? 'Eksponentfeltet er null. Bruk eksponenten $1-127=-126$ og et ledende 0-bit i signifikanden.'
    : `Eksponenten \`${expBits}\` har verdien ${exponent}. Trekk fra forskyvningen: $${exponent}-127=${power}$.`)
  steps.push(`Brøkdelen er $${fractionSum(fracBits)} = ${texDecimal(fraction)}$. Signifikanden er $${hidden} + ${texDecimal(fraction)}$${hidden ? ' med skjult 1-bit' : ''}.`)
  steps.push(String.raw`Tallet er $(-1)^${sign}\cdot(${hidden}+${texDecimal(fraction)})\cdot2^{${power}}=${texDecimal(value)}$.`)
  return steps
}

export function explainFloatToHex(n: number): string[] {
  const hex = floatToHex(n)
  const value = hexToFloat(hex)!
  const { sign, expBits, fracBits, exponent, fraction } = floatParts(floatWord(hex)!)
  const steps = [`Fortegnsbitet er \`${sign}\`.`]
  if (!Object.is(n, value)) {
    steps.push(`Avrunding til enkeltpresisjon gir ${Number.isFinite(value) ? decimal(value) : 'uendelig'}.`)
  }
  if (exponent === 255) {
    steps.push(Number.isNaN(value)
      ? 'NaN bruker bare enere i eksponentfeltet og en brøkdel ulik null.'
      : 'Uendelig bruker bare enere i eksponentfeltet og brøkdel lik null.')
  } else if (exponent === 0) {
    steps.push(fraction === 0
      ? 'Null bruker bare nuller i eksponent- og brøkfeltet.'
      : String.raw`Et subnormalt tall har eksponentfelt lik null og et ledende 0-bit. Skriv absoluttverdien som $${texDecimal(fraction)}\cdot 2^{-126}$.`)
    if (fraction !== 0) steps.push(`Brøkdelen er $${fractionSum(fracBits)}$, som gir \`${fracBits}\`.`)
  } else {
    const power = exponent - 127
    const magnitude = texDecimal(Math.abs(value))
    steps.push(String.raw`Finn den største toerpotensen som ikke overstiger absoluttverdien: $2^{${power}}\le ${magnitude}<2^{${power + 1}}$.`)
    steps.push(`Legg til forskyvningen: $${power}+127=${exponent}$. Eksponentfeltet blir \`${expBits}\`.`)
    steps.push(String.raw`Del absoluttverdien på $2^{${power}}$ og trekk fra den skjulte 1-eren: $f=\frac{${magnitude}}{2^{${power}}}-1=${texDecimal(fraction)}$.`)
    steps.push(`Skriv brøkdelen som $${fractionSum(fracBits)}$. Det gir feltet \`${fracBits}\`.`)
  }
  steps.push(`Sett sammen \`${sign}\` \`${expBits}\` \`${fracBits}\`. Hver gruppe på fire bit gir ett heksadesimalt siffer i \`${hex}\`.`)
  return steps
}
