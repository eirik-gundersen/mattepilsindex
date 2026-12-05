import { AssemblyError } from './model'

const quoted = /"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/
const token = new RegExp(`${quoted.source}|#[^\\n]*|[^"'#\\s,()]+|[^\\s]`, 'g')
const symbol = '[A-Za-z_.$][A-Za-z_.$0-9]*'
export const symbolPattern = new RegExp(`^${symbol}$`)
export const labelPattern = new RegExp(`^(${symbol}|[0-9]+)\\s*:\\s*`)

export type SourceLine = { line: number; labels: string[]; op: string; args: string[] }

export function splitLabels(source: string) {
  let rest = source.trimStart()
  const labels: string[] = []
  let match: RegExpExecArray | null
  while ((match = labelPattern.exec(rest))) {
    labels.push(match[1])
    rest = rest.slice(match[0].length)
  }

  return { labels, rest }
}

export function parseLine(source: string, line: number): SourceLine {
  // Strip comments outside literals before splitting operands.
  const comment = [...source.matchAll(token)].find(([part]) => part.startsWith('#'))
  const { labels, rest } = splitLabels(source.slice(0, comment?.index).trimEnd())
  const [, op = '', operands = ''] = /^(\S+)\s*(.*)$/.exec(rest) ?? []
  const commas: string[] = []
  const spaces: string[] = []
  let depth = 0
  let fieldStart = 0
  let tokenStart = 0
  const separators = new RegExp(`${quoted.source}|["'(),]|\\s+`, 'g')
  for (const { 0: part, index } of operands.matchAll(separators)) {
    if (part === '"' || part === "'") throw new AssemblyError('Uavsluttet sitat.', line)
    if (part === '(') depth++
    if (part === ')' && --depth < 0) throw new AssemblyError('Ubalanserte parenteser.', line)
    if (!depth && (part === ',' || /^\s/.test(part))) {
      spaces.push(operands.slice(tokenStart, index))
      tokenStart = index + part.length
      if (part === ',') {
        commas.push(operands.slice(fieldStart, index))
        fieldStart = tokenStart
      }
    }
  }
  if (depth) throw new AssemblyError('Ubalanserte parenteser.', line)
  const fields = commas.length ? [...commas, operands.slice(fieldStart)] : [...spaces, operands.slice(tokenStart)]
  return { line, labels, op: op.toLowerCase(), args: fields.map((field) => field.trim()).filter(Boolean) }
}

const precedence = new Map([
  ['|', 1], ['&', 2], ['+', 3], ['-', 3], ['*', 4], ['/', 4], ['%', 4], ['@', 5],
])

const characterEscapes = new Map([
  ['n', '\n'], ['r', '\r'], ['t', '\t'], ['0', '\0'], ["'", "'"], ['"', '"'], ['\\', '\\'],
])

export function evaluate(expression: string, resolve: (name: string) => bigint, line: number): bigint {
  const scanner = new RegExp(
    `\\s*(0[xX][\\da-fA-F]+|0[bB][01]+|0[oO][0-7]+|\\d+[fb](?![\\w.$])|\\d+|${symbol}|'(?:\\\\.|[^'\\\\])*'|[^\\s])`,
    'gy',
  )
  let current = scanner.exec(expression)?.[1]
  const next = () => { current = scanner.exec(expression)?.[1] }
  const fail = (message: string): never => { throw new AssemblyError(`${message} «${expression}».`, line) }

  function primary(depth: number): bigint {
    if (depth > 64) return fail('For dypt uttrykk')
    const value = current
    next()
    if (!value) return fail('Mangler et ledd i')
    if (value === '+' || value === '-') {
      const operand = primary(depth + 1)
      return value === '-' ? -operand : operand
    }
    if (value === '(') {
      const inner = binary(1, depth + 1)
      if (current !== ')') return fail('Mangler sluttparentes i')
      next()
      return inner
    }
    if (value.startsWith("'")) {
      const literal = value.slice(1, -1)
      const char = literal.startsWith('\\') ? characterEscapes.get(literal.slice(1)) : literal
      if (!char || [...char].length !== 1) return fail('Ugyldig tegnliteral')
      return BigInt(char.codePointAt(0)!)
    }
    if (/^(?:\d+|0x[\da-f]+|0b[01]+|0o[0-7]+)$/i.test(value)) return BigInt(value)
    if (symbolPattern.test(value) || /^\d+[fb]$/.test(value)) return resolve(value)
    return fail('Ugyldig ledd i')
  }

  function binary(min: number, depth: number): bigint {
    let left = primary(depth)
    while (current) {
      const op = current
      const level = precedence.get(op) ?? 0
      if (level < min) break
      next()
      const right = binary(level + 1, depth)
      switch (op) {
        case '|': left |= right; break
        case '&': left &= right; break
        case '+': left += right; break
        case '-': left -= right; break
        case '*': left *= right; break
        case '/':
        case '%':
          if (right === 0n) return fail('Deling på null i')
          left = op === '/' ? left / right : left % right
          break
        case '@':
          if (right < 1n || right > 64n) return fail('Ugyldig fortegnsbredde i')
          left = BigInt.asIntN(Number(right), left)
          break
      }
      left = BigInt.asIntN(64, left)
    }
    return left
  }

  const value = binary(1, 0)
  if (current) return fail('Uventet ledd i')
  return value
}
