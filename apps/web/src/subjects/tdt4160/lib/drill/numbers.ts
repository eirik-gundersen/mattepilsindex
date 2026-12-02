import { int, pick, type Rand } from './rand'

type Base = 2 | 10 | 16

const baseNames: Record<Base, string> = { 2: 'binær', 10: 'desimal', 16: 'heksadesimal' }

function pattern(value: number, base: Base): string {
  const digits = value.toString(base).toUpperCase()
  if (base === 2) return '0b' + digits
  if (base === 16) return '0x' + digits
  return digits
}

function read(input: string, base: Base, width?: number): number | null {
  const cleaned = input.replace(/\s/g, '')
  if (base === 10) return /^[+-]?[0-9]+$/.test(cleaned) ? Number(cleaned) : null
  const digits = cleaned.replace(base === 2 ? /^0b/i : /^0x/i, '')
  const valid = base === 2 ? /^[01]+$/ : /^[0-9a-f]+$/i
  if (!valid.test(digits) || (width !== undefined && digits.length !== width)) return null
  return Number.parseInt(digits, base)
}

function positionalSum(value: number, base: Base): string {
  const digits = value.toString(base)
  return Array.from(digits, (digit, i) => {
    const number = Number.parseInt(digit, base)
    return number === 0 ? '' : String.raw`${number}\cdot${base}^{${digits.length - i - 1}}`
  }).filter(Boolean).join(' + ') || '0'
}

function conversionSteps(value: number, from: Base, to: Base): string[] {
  if (from !== 10 && to !== 10) {
    return from === 2
      ? ['Start fra høyre og grupper bitene fire og fire. Fyll på med nuller til venstre om nødvendig.', 'Bytt hver gruppe med det tilsvarende heksadesimale sifferet.']
      : ['Bytt hvert heksadesimale siffer med fire bit. Behold rekkefølgen.']
  }
  const base = from === 10 ? to : from
  const sum = positionalSum(value, base)
  return from === 10
    ? [`Del gjentatte ganger på ${to}. Restene, lest fra siste til første, gir sifrene.`, `Kontroll med plassverdier: $${sum} = ${value}$.`]
    : [`Gang hvert siffer med plassverdien sin og summer: $${sum} = ${value}$.`]
}

function unsignedTask(rand: Rand) {
  const bases: Base[] = [2, 10, 16]
  const from = pick(rand, bases)
  const to = pick(rand, bases.filter(base => base !== from))
  const value = int(rand, 0, 0xfff)
  const answer = pattern(value, to)
  return {
    prompt: `Skriv \`${pattern(value, from)}\` på ${baseNames[to]} form.`,
    answer,
    check: (input: string) => read(input, to) === value,
    steps: [...conversionSteps(value, from, to), `Svaret er \`${answer}\`.`],
  }
}

function complementTask(rand: Rand) {
  const width = pick(rand, [8, 12, 16, 32])
  const magnitudeLimit = 2 ** (width - 1)
  const modulus = 2 ** width
  const value = rand() < 0.75 ? int(rand, -magnitudeLimit, -1) : int(rand, 0, magnitudeLimit - 1)
  const encode = rand() < 0.5
  const word = value < 0 ? modulus + value : value
  const bits = word.toString(2).padStart(width, '0')
  const answer = encode ? bits : String(value)
  const steps = []
  if (encode) {
    if (value < 0) {
      const magnitudeBits = Math.abs(value).toString(2).padStart(width, '0')
      const inverted = (modulus - 1 - Math.abs(value)).toString(2).padStart(width, '0')
      steps.push(`Skriv absoluttverdien med ${width} bit: \`${magnitudeBits}\`. Inverter bitene til \`${inverted}\` og legg til 1.`)
    } else {
      steps.push(`Skriv tallet i binær og fyll ut med nuller til venstre til du har ${width} bit.`)
    }
  } else {
    steps.push(`Les først bitmønsteret uten fortegn: \`${bits}\` gir ${word}.`)
    steps.push(value < 0
      ? `Fortegnsbitet er 1. Trekk fra $2^{${width}}$: $${word}-${modulus}=${value}$.`
      : 'Fortegnsbitet er 0, så verdien beholdes.')
  }
  return {
    prompt: encode
      ? `Skriv \`${value}\` i toerkomplement med ${width} bit.`
      : `Hvilken desimalverdi har \`${bits}\` i toerkomplement med ${width} bit?`,
    answer,
    check: (input: string) => encode ? read(input, 2, width) === word : read(input, 10) === value,
    steps: [...steps, `Svaret er \`${answer}\`.`],
  }
}

export function randomNumberTask(rand: Rand): { prompt: string; answer: string; check(input: string): boolean; steps: string[] } {
  return rand() < 0.5 ? unsignedTask(rand) : complementTask(rand)
}
