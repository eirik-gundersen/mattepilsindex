import { autocompletion, closeCompletion, type Completion, type CompletionContext } from '@codemirror/autocomplete'
import { defaultKeymap, history, historyKeymap, indentWithTab, temporarilySetTabFocusMode } from '@codemirror/commands'
import { HighlightStyle, indentUnit, StreamLanguage, syntaxHighlighting, syntaxTree } from '@codemirror/language'
import { linter, lintGutter, setDiagnosticsEffect, type Diagnostic } from '@codemirror/lint'
import { EditorState, Prec, StateEffect, StateField, type Text } from '@codemirror/state'
import { EditorView, hoverTooltip, keymap, lineNumbers, tooltips } from '@codemirror/view'
import { tags } from '@lezer/highlight'
import { assemble, directives, instructionNames } from './assembler'
import { ecallDocs, instructionDocs, instructionHelp, registerRole } from './docs'
import { registerNames, registers } from './isa'
import { AssemblyError } from './model'
import { labelPattern, splitLabels } from './syntax'

const mnemonics = new Set(instructionNames)
const word = /[A-Za-z_.$][\w.$]*/
const localReference = /\d+[fb](?![\w.$])/

const language = StreamLanguage.define({
  startState: () => ({ inOperands: false }),
  languageData: { commentTokens: { line: '#' } },
  mergeTokens: false,
  token(stream, state) {
    if (stream.sol()) state.inOperands = false
    if (stream.eatSpace()) return null
    if (stream.eat('#')) {
      stream.skipToEnd()
      return 'lineComment'
    }
    if (stream.match(/"(?:\\.|[^"\\])*(?:"|$)/)) return 'string'
    if (stream.match(/'(?:\\.|[^'\\])*(?:'|$)/)) return 'character'
    if (!state.inOperands) {
      if (stream.match(labelPattern, false)) {
        stream.match(/[\w.$]+/)
        return 'labelDefinition'
      }
      if (stream.eat(':')) return null
      state.inOperands = true
      if (stream.match(/\.[\w.$]+|[A-Za-z_][\w.$]*/)) {
        const opcode = stream.current().toLowerCase()
        if (opcode.startsWith('.')) return 'meta'
        return mnemonics.has(opcode) ? 'keyword' : null
      }
    }
    if (stream.match(/%(?:hi|lo|pcrel_hi|pcrel_lo)(?![\w.$])/)) return 'operatorKeyword'
    if (stream.match(localReference)) return 'labelName'
    if (stream.match(/[+-]?(?:0x[\da-f]+|0b[01]+|0o[0-7]+|\d+)(?![\w.$])/i)) return 'number'
    if (stream.match(word)) return registers.has(stream.current()) ? 'registerName' : 'labelName'
    stream.next()
    return null
  },
  tokenTable: {
    labelDefinition: tags.definition(tags.labelName),
    registerName: tags.variableName,
  },
})

const highlighting = HighlightStyle.define([
  { tag: tags.keyword, class: 'rv-op' },
  { tag: tags.variableName, class: 'rv-register' },
  { tag: [tags.number, tags.character], class: 'rv-number' },
  { tag: tags.string, class: 'rv-string' },
  { tag: tags.comment, class: 'rv-comment' },
  { tag: [tags.meta, tags.operatorKeyword], class: 'rv-directive' },
  { tag: tags.labelName, class: 'rv-label' },
  { tag: tags.definition(tags.labelName), class: 'rv-label rv-definition' },
])

const labelCache = new WeakMap<Text, Map<string, number[]>>()

function labelsIn(doc: Text) {
  const cached = labelCache.get(doc)
  if (cached) return cached
  const labels = new Map<string, number[]>()
  const lines = doc.iterLines()
  let line = 0
  while (!lines.next().done) {
    line++
    for (const label of splitLabels(lines.value).labels) {
      const definitions = labels.get(label) ?? []
      definitions.push(line)
      labels.set(label, definitions)
    }
  }
  labelCache.set(doc, labels)
  return labels
}

function localDefinition(lines: number[] | undefined, line: number, direction: string) {
  if (!lines) return
  const next = lines.findIndex((n) => n > line)
  if (direction === 'f') return lines[next]
  return next === -1 ? lines.at(-1) : lines[next - 1]
}

function registerAlias(index: number) {
  return index === 8 ? 's0 / fp' : registerNames[index]
}

const statementOptions: Completion[] = [
  ...instructionNames.map((name) => ({ label: name, detail: instructionDocs[name][0], type: 'keyword' })),
  ...directives.map((label) => ({ label })),
]
const registerOptions: Completion[] = [...registers].map(([label, index]) => ({
  label,
  detail: label.startsWith('x') ? registerAlias(index) : `x${index}`,
  type: 'variable',
}))
const ecallOptions = Object.entries(ecallDocs).map(([label, detail]) => ({ label, detail }))
const completionOrder = new Intl.Collator('nb', { numeric: true })

function complete(context: CompletionContext) {
  const { state, pos, explicit } = context
  const node = syntaxTree(state).resolveInner(pos, -1)
  if (node.name === 'lineComment' || node.name === 'string' || node.name === 'character') return null
  const line = state.doc.lineAt(pos)
  const { rest } = splitLabels(state.sliceDoc(line.from, pos))
  const token = context.matchBefore(/[\w.$]+/)
  const from = token?.from ?? pos
  if (/^li\s+(?:a7|x17)\s*,\s*\d*$/i.test(rest)) {
    return { from, options: ecallOptions, validFor: /^\d*$/ }
  }
  if (!explicit && !token) return null
  if (!/\s/.test(rest)) return { from, options: statementOptions, validFor: /^[\w.$]*$/ }

  const labelOptions: Completion[] = []
  for (const [label, lines] of labelsIn(state.doc)) {
    if (!/^\d+$/.test(label)) {
      labelOptions.push({ label, detail: `Linje ${lines[0]}`, type: 'constant' })
      continue
    }
    for (const direction of ['f', 'b']) {
      const definition = localDefinition(lines, line.number, direction)
      if (definition !== undefined) {
        labelOptions.push({ label: label + direction, detail: `Linje ${definition}`, type: 'constant' })
      }
    }
  }
  return { from, options: [...registerOptions, ...labelOptions], validFor: /^[\w.$]*$/ }
}

const instructionHover = hoverTooltip((view, pos, side) => {
  const { state } = view
  const node = syntaxTree(state).resolveInner(pos, side)
  const name = state.sliceDoc(node.from, node.to)
  const line = state.doc.lineAt(pos).number
  let title = name
  let description: string | undefined
  let expansion: string | undefined

  switch (node.name) {
    case 'keyword': {
      const help = instructionHelp(name.toLowerCase())
      title = help.signature
      description = help.description
      expansion = help.expansion
      break
    }
    case 'registerName': {
      const index = registers.get(name)!
      title = `${registerAlias(index)} = x${index}`
      description = registerRole(index)
      break
    }
    case 'labelDefinition':
    case 'labelName': {
      const labels = labelsIn(state.doc)
      const local = /^(\d+)([fb])$/.exec(name)
      const definition = node.name === 'labelDefinition' ? line
        : local ? localDefinition(labels.get(local[1]), line, local[2])
        : labels.get(name)?.[0]
      if (definition === undefined) return null
      description = `Definert på linje ${definition}.`
      break
    }
    default:
      return null
  }

  return {
    pos: node.from,
    end: node.to,
    above: true,
    create() {
      const document = view.dom.ownerDocument
      const dom = document.createElement('div')
      dom.className = 'riscv-help'
      const heading = document.createElement('strong')
      heading.textContent = title
      const body = document.createElement('div')
      body.textContent = description ?? ''
      dom.appendChild(heading)
      dom.appendChild(body)
      if (expansion) {
        const code = document.createElement('code')
        code.textContent = expansion
        dom.appendChild(code)
      }
      if (title === 'ecall') {
        const list = document.createElement('dl')
        for (const [number, meaning] of Object.entries(ecallDocs)) {
          const key = document.createElement('dt')
          key.textContent = number
          const value = document.createElement('dd')
          value.textContent = meaning
          list.appendChild(key)
          list.appendChild(value)
        }
        dom.appendChild(list)
      }
      return { dom }
    },
  }
}, { hideOnChange: true })

type LineError = { line: number; message: string }
const ranWithError = StateEffect.define<LineError>()
const runtimeError = StateField.define<LineError | null>({
  create: () => null,
  update(previous, tr) {
    if (tr.docChanged) return null
    return tr.effects.find((effect) => effect.is(ranWithError))?.value ?? previous
  },
})

function errorDiagnostic(doc: Text, error: LineError): Diagnostic {
  const line = doc.line(error.line)
  const start = Math.max(0, line.text.search(/\S/))
  return { from: line.from + start, to: line.to, severity: 'error', message: error.message }
}

const assemblyLint = linter(({ state }) => {
  const error = state.field(runtimeError)
  if (error) return [errorDiagnostic(state.doc, error)]
  try {
    assemble(state.doc.toString())
    return []
  } catch (error) {
    if (error instanceof AssemblyError) return [errorDiagnostic(state.doc, error)]
    throw error
  }
}, { delay: 250 })

export function markRuntimeError(view: EditorView, error: LineError) {
  view.dispatch({
    effects: [ranWithError.of(error), setDiagnosticsEffect.of([errorDiagnostic(view.state.doc, error)])],
  })
}

export function riscvEditorExtensions(run: (view: EditorView) => void) {
  const runCode = (view: EditorView) => {
    run(view)
    return true
  }

  return [
    language,
    syntaxHighlighting(highlighting),
    lineNumbers(),
    indentUnit.of('    '),
    EditorState.tabSize.of(4),
    history(),
    Prec.highest(keymap.of([
      { key: 'Mod-Enter', run: runCode },
      { mac: 'Ctrl-Enter', run: runCode },
      { key: 'Escape', run(view) {
        closeCompletion(view)
        return temporarilySetTabFocusMode(view)
      } },
    ])),
    keymap.of([indentWithTab, ...defaultKeymap, ...historyKeymap]),
    EditorView.contentAttributes.of({
      'aria-labelledby': 'riscv-label',
      'aria-describedby': 'riscv-keys',
      spellcheck: 'false',
      autocapitalize: 'off',
      autocorrect: 'off',
    }),
    EditorState.phrases.of({ Completions: 'Forslag', 'Selection deleted': 'Markering slettet' }),
    autocompletion({
      override: [complete],
      compareCompletions: (a, b) => completionOrder.compare(a.label, b.label),
    }),
    tooltips({
      tooltipSpace(view) {
        const bounds = view.dom.getBoundingClientRect()
        const viewport = view.dom.ownerDocument.documentElement
        return {
          top: 0,
          bottom: viewport.clientHeight,
          left: Math.max(8, bounds.left),
          right: Math.min(viewport.clientWidth - 8, bounds.right),
        }
      },
    }),
    instructionHover,
    runtimeError,
    assemblyLint,
    lintGutter(),
    EditorState.transactionExtender.of((tr) => tr.docChanged ? { effects: setDiagnosticsEffect.of([]) } : null),
  ]
}
