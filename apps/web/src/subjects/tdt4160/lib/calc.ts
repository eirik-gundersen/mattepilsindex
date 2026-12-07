// Regnemotoren bak kalkulatoren (components/Calculator.tsx). Skriv som i GeoGebra: 2800000*1.5 / (18*10^9).
//
//  tall        12  1.5  1,5  2e9  0x1F  0b1010  0o17
//  prefikser   2ns  3GHz  4KiB  64k  1.5M  (p n u µ m k K M G T, Ki Mi Gi Ti, med eller uten enhet Hz s B b bit)
//  operatorer  + - * / ^ (eller **)  mod  !  og ganging uten tegn: 2pi, 3(4+1), 2 x 3
//  bitvis      & | xor ~ << >>   (heltall)
//  funksjoner  sqrt cbrt ln lg ld log log2 log10 log(b, x) exp abs floor ceil round min max sin cos tan asin acos atan
//  konstanter  pi π e ans
//  omgjøring   «255 i hex», «0x40 to bin», «1e-9 som dec»
// log(x) er tierlogaritmen, ln den naturlige og ld/log2 totallslogaritmen.

export type Base = 'dec' | 'hex' | 'bin' | 'oct'
export type CalcResult = { ok: true; value: number; base?: Base } | { ok: false; error: string }

type Tok =
  | { t: 'num'; v: number; raw: string; start: number; end: number; plainInt: boolean }
  | { t: 'id'; v: string; start: number; end: number }
  | { t: 'op'; v: string; start: number; end: number }

const prefixes: Record<string, number> = {
  p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, 'μ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9, T: 1e12,
  Ki: 2 ** 10, Mi: 2 ** 20, Gi: 2 ** 30, Ti: 2 ** 40,
}
const units = ['Hz', 'hz', 's', 'B', 'b', 'bit', 'bits', 'byte', 'bytes']

/** Bokstavene rett bak et tall, hvis de er et prefiks og/eller en enhet: 2ns, 4KiB, 3GHz, 8B. */
function suffixFactor(word: string): number | undefined {
  if (units.includes(word)) return 1
  for (const [p, f] of Object.entries(prefixes)) {
    if (word === p) return f
    if (word.startsWith(p) && units.includes(word.slice(p.length))) return f
  }
  return undefined
}

const opChars = ['**', '<<', '>>', '+', '-', '*', '/', '^', '(', ')', ',', ';', '!', '&', '|', '~', '×', '·', '÷', '−']

function tokenize(src: string): Tok[] {
  const out: Tok[] = []
  let i = 0
  const prevIsValue = () => {
    const p = out[out.length - 1]
    return !!p && (p.t === 'num' || (p.t === 'op' && (p.v === ')' || p.v === '!')) || (p.t === 'id' && p.v !== 'mod' && p.v !== 'xor'))
  }
  while (i < src.length) {
    const c = src[i]
    if (/\s/.test(c)) {
      i++
      continue
    }
    const start = i
    const based = /^0([xXbBoO])([0-9a-fA-F_]+)/.exec(src.slice(i))
    if (based) {
      const radix = { x: 16, b: 2, o: 8 }[based[1].toLowerCase() as 'x' | 'b' | 'o']
      const digits = based[2].replace(/_/g, '')
      const valid = radix === 16 ? /^[0-9a-f]+$/i : radix === 2 ? /^[01]+$/ : /^[0-7]+$/
      if (!valid.test(digits)) throw new Error(`Ugyldig tall: ${based[0]}`)
      i += based[0].length
      out.push({ t: 'num', v: Number(BigInt(`0${based[1].toLowerCase()}${digits}`)), raw: based[0], start, end: i, plainInt: false })
      continue
    }
    const dec = /^(\d+(?:_\d+)*(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(src.slice(i))
    if (dec) {
      i += dec[0].length
      let v = Number(dec[0].replace(/_/g, ''))
      const word = /^[A-Za-zµμ]+/.exec(src.slice(i))?.[0]
      const f = word !== undefined ? suffixFactor(word) : undefined
      if (word !== undefined && f !== undefined) {
        v *= f
        i += word.length
      }
      out.push({ t: 'num', v, raw: dec[0], start, end: i, plainInt: /^\d+$/.test(dec[0]) && f === undefined })
      continue
    }
    // «2 x 3» og «2x3»: x mellom to verdier er ganging.
    if (c === 'x' && prevIsValue() && !/[A-Za-z_]/.test(src[i + 1] ?? '')) {
      i++
      out.push({ t: 'op', v: '*', start, end: i })
      continue
    }
    const word = /^[A-Za-zπµμ_][A-Za-z0-9_]*/.exec(src.slice(i))
    if (word) {
      i += word[0].length
      out.push({ t: 'id', v: word[0], start, end: i })
      continue
    }
    const op = opChars.find((o) => src.startsWith(o, i))
    if (!op) throw new Error(`Ukjent tegn: ${c}`)
    i += op.length
    const v = op === '×' || op === '·' ? '*' : op === '÷' ? '/' : op === '−' ? '-' : op === '**' ? '^' : op
    out.push({ t: 'op', v, start, end: i })
  }
  return out
}

const fns: Record<string, (...a: number[]) => number> = {
  sqrt: Math.sqrt, cbrt: Math.cbrt, ln: Math.log, lg: Math.log10, log10: Math.log10, ld: Math.log2, log2: Math.log2,
  exp: Math.exp, abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan,
  min: Math.min, max: Math.max,
  log: (a, b) => (b === undefined ? Math.log10(a) : Math.log(b) / Math.log(a)),
}
const consts: Record<string, number> = { pi: Math.PI, 'π': Math.PI, e: Math.E }

function toBig(x: number, op: string): bigint {
  if (!Number.isSafeInteger(x)) throw new Error(`${op} krever heltall`)
  return BigInt(x)
}

function factorial(n: number) {
  if (!Number.isInteger(n) || n < 0) throw new Error('! krever et heltall ≥ 0')
  if (n > 170) return Infinity
  let r = 1
  for (let k = 2; k <= n; k++) r *= k
  return r
}

class Parser {
  i = 0
  args = 0
  constructor(
    private toks: Tok[],
    private ans: number | undefined,
  ) {}
  peek() {
    return this.toks[this.i]
  }
  isOp(v: string) {
    const t = this.peek()
    return !!t && t.t === 'op' && t.v === v
  }
  isId(v: string) {
    const t = this.peek()
    return !!t && t.t === 'id' && t.v === v
  }
  expect(v: string) {
    if (!this.isOp(v)) throw new Error(this.peek() ? `Ventet «${v}»` : 'Uttrykket er ikke ferdig')
    this.i++
  }
  parse() {
    if (!this.toks.length) throw new Error('Tomt')
    const v = this.bitor()
    if (this.peek()) throw new Error(`Uventet «${(this.peek() as { v: unknown }).v}»`)
    return v
  }
  bitor(): number {
    let v = this.bitxor()
    while (this.isOp('|')) {
      this.i++
      v = Number(toBig(v, '|') | toBig(this.bitxor(), '|'))
    }
    return v
  }
  bitxor(): number {
    let v = this.bitand()
    while (this.isId('xor')) {
      this.i++
      v = Number(toBig(v, 'xor') ^ toBig(this.bitand(), 'xor'))
    }
    return v
  }
  bitand(): number {
    let v = this.shift()
    while (this.isOp('&')) {
      this.i++
      v = Number(toBig(v, '&') & toBig(this.shift(), '&'))
    }
    return v
  }
  shift(): number {
    let v = this.add()
    for (;;) {
      if (this.isOp('<<')) {
        this.i++
        v = Number(toBig(v, '<<') << toBig(this.add(), '<<'))
      } else if (this.isOp('>>')) {
        this.i++
        v = Number(toBig(v, '>>') >> toBig(this.add(), '>>'))
      } else return v
    }
  }
  add(): number {
    let v = this.mul()
    for (;;) {
      if (this.isOp('+')) {
        this.i++
        v += this.mul()
      } else if (this.isOp('-')) {
        this.i++
        v -= this.mul()
      } else return v
    }
  }
  startsValue() {
    const t = this.peek()
    if (!t) return false
    if (t.t === 'num') return true
    if (t.t === 'id') return t.v !== 'mod' && t.v !== 'xor'
    return t.v === '('
  }
  mul(): number {
    let v = this.unary()
    for (;;) {
      if (this.isOp('*')) {
        this.i++
        v *= this.unary()
      } else if (this.isOp('/')) {
        this.i++
        v /= this.unary()
      } else if (this.isId('mod')) {
        this.i++
        const m = this.unary()
        v = ((v % m) + m) % m
      } else if (this.startsValue()) {
        v *= this.power()
      } else return v
    }
  }
  unary(): number {
    if (this.isOp('-')) {
      this.i++
      return -this.unary()
    }
    if (this.isOp('+')) {
      this.i++
      return this.unary()
    }
    if (this.isOp('~')) {
      this.i++
      return Number(~toBig(this.unary(), '~'))
    }
    return this.power()
  }
  power(): number {
    const base = this.postfix()
    if (this.isOp('^')) {
      this.i++
      return base ** this.unary()
    }
    return base
  }
  postfix(): number {
    let v = this.primary()
    while (this.isOp('!')) {
      this.i++
      v = factorial(v)
    }
    return v
  }
  primary(): number {
    const t = this.peek()
    if (!t) throw new Error('Uttrykket er ikke ferdig')
    if (t.t === 'num') {
      this.i++
      // 1,5 er 1.5 når kommaet står inntil sifrene og vi ikke er inne i argumentene til en funksjon.
      const comma = this.peek()
      const next = this.toks[this.i + 1]
      if (this.args === 0 && t.plainInt && comma?.t === 'op' && comma.v === ',' && comma.start === t.end && next?.t === 'num' && next.start === comma.end && /^\d+$/.test(next.raw)) {
        this.i += 2
        const frac = Number(`0.${next.raw}`) * (next.v / Number(next.raw))
        return t.v + frac
      }
      return t.v
    }
    if (t.t === 'op' && t.v === '(') {
      this.i++
      const saved = this.args
      this.args = 0
      const v = this.bitor()
      this.args = saved
      this.expect(')')
      return v
    }
    if (t.t === 'id') {
      this.i++
      const name = t.v
      if (name in fns) {
        const f = fns[name]
        if (this.isOp('(')) {
          this.i++
          this.args++
          const args = [this.bitor()]
          while (this.isOp(',') || this.isOp(';')) {
            this.i++
            args.push(this.bitor())
          }
          this.args--
          this.expect(')')
          return f(...args)
        }
        // sqrt 2, ln 8: funksjon uten parentes tar neste faktor.
        return f(this.power())
      }
      if (name in consts) return consts[name]
      if (name === 'ans') {
        if (this.ans === undefined) throw new Error('Ingen svar ennå')
        return this.ans
      }
      throw new Error(`Ukjent: ${name}`)
    }
    throw new Error(`Uventet «${t.v}»`)
  }
}

const convert = /\s+(?:i|in|to|som|til)\s+(hex|bin|oct|dec|desimal|binær|heksa)\s*$/i

export function evaluate(src: string, ans?: number): CalcResult {
  try {
    let text = src.trim().replace(/^=\s*/, '')
    let base: Base | undefined
    const m = convert.exec(text)
    if (m) {
      const word = m[1].toLowerCase()
      base = word.startsWith('hex') || word === 'heksa' ? 'hex' : word.startsWith('bin') ? 'bin' : word === 'oct' ? 'oct' : 'dec'
      text = text.slice(0, m.index)
    }
    const value = new Parser(tokenize(text), ans).parse()
    if (Number.isNaN(value)) return { ok: false, error: 'Ikke et tall' }
    return { ok: true, value, base }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Feil' }
  }
}

const sup: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }

/** Tallet slik det kan limes inn igjen: 0.000233333333333, 1.5e-12, 4194304. */
export function plain(v: number): string {
  if (!Number.isFinite(v)) return v > 0 ? '∞' : v < 0 ? '-∞' : 'NaN'
  if (Number.isInteger(v) && Math.abs(v) < 1e21) return String(v)
  const a = Math.abs(v)
  if (a !== 0 && (a < 1e-6 || a >= 1e15)) return v.toExponential(10).replace(/\.?0+e/, 'e').replace('e+', 'e')
  return String(Number(v.toPrecision(12)))
}

/** Mantisse og eksponent når svaret vises som m × 10ⁿ (veldig store og små tall), ellers undefined. */
export function sciParts(v: number): { mant: string; exp: number } | undefined {
  const a = Math.abs(v)
  if (!Number.isFinite(v) || a === 0 || (a >= 1e-3 && a < 1e15)) return undefined
  const [m, e] = v.toExponential(9).split('e')
  return { mant: m.replace(/\.?0+$/, ''), exp: Number(e) }
}

/** Hovedsvaret, med mellomrom mellom tusener og ×10ⁿ for veldig store og små tall. */
export function pretty(v: number): string {
  if (!Number.isFinite(v)) return plain(v)
  const a = Math.abs(v)
  if (a !== 0 && (a < 1e-3 || a >= 1e15)) {
    const [m, e] = v.toExponential(9).split('e')
    const mant = m.replace(/\.?0+$/, '')
    return `${mant} × 10${e.replace('+', '').replace(/./g, (ch) => sup[ch] ?? ch)}`
  }
  const s = plain(v)
  const [int, frac] = s.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return frac ? `${grouped}.${frac}` : grouped
}

const engPrefix: [number, string][] = [
  [1e12, 'T'], [1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p'],
]

/** 0.000233 → «233.333 µ». Greit for tider (s), frekvenser (Hz) og størrelser. */
export function engineering(v: number): string | undefined {
  const a = Math.abs(v)
  if (!Number.isFinite(v) || a === 0 || a >= 1e15 || a < 1e-12) return undefined
  const [f, p] = engPrefix.find(([f]) => a >= f) ?? engPrefix[engPrefix.length - 1]
  if (!p) return undefined
  return `${Number((v / f).toPrecision(6))} ${p}`
}

/** Totallspotens: 4194304 → «2²²». */
export function powerOfTwo(v: number): string | undefined {
  if (!Number.isInteger(v) || v < 2) return undefined
  const k = Math.log2(v)
  if (!Number.isInteger(k)) return undefined
  return `2${String(k).replace(/./g, (ch) => sup[ch] ?? ch)}`
}

/** Heltall som hex, binært og oktalt. Negative tall i 32-biters toerkomplement når de får plass. */
export function radixes(v: number): { hex: string; bin: string; oct: string; note?: string } | undefined {
  if (!Number.isSafeInteger(v)) return undefined
  if (v < 0) {
    if (v < -(2 ** 31)) return undefined
    const u = v >>> 0
    return { hex: `0x${u.toString(16).toUpperCase()}`, bin: `0b${group(u.toString(2), 4)}`, oct: `0o${u.toString(8)}`, note: '32-bit toerkomplement' }
  }
  return { hex: `0x${group(v.toString(16).toUpperCase(), 4)}`, bin: `0b${group(v.toString(2), 4)}`, oct: `0o${v.toString(8)}` }
}

function group(s: string, n: number) {
  return s.replace(new RegExp(`\\B(?=(.{${n}})+$)`, 'g'), '_')
}

/** Det som kopieres når man trykker Enter: i valgt tallsystem, ellers som desimaltall. */
export function copyText(v: number, base?: Base): string {
  const r = base && base !== 'dec' ? radixes(v) : undefined
  return r ? r[base as 'hex' | 'bin' | 'oct'].replace(/_/g, '') : plain(v)
}
