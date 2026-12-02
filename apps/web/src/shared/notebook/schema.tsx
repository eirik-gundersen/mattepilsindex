// Det notatsidene har i tillegg til det BlockNote har fra før: formler i teksten ($…$) og formelblokker ($$…$$).
import { BlockNoteSchema, defaultBlockSpecs, defaultInlineContentSpecs } from '@blocknote/core'
import { createReactBlockSpec, createReactInlineContentSpec } from '@blocknote/react'
import katex from 'katex'
import { Plugin } from 'prosemirror-state'
import { useEffect, useRef, useState } from 'react'

function tex(src: string, displayMode: boolean) {
  return katex.renderToString(src, { displayMode, throwOnError: false, strict: false })
}

/**
 * Skriver man $x^2$ i teksten, blir det en formel når den siste $ er skrevet. «$ » (med mellomrom etter) og $$
 * blir stående, så kronebeløp og vanlig tekst går fint.
 */
const mathInput = {
  key: 'mathInput',
  prosemirrorPlugins: [
    new Plugin({
      props: {
        handleTextInput(view, from, to, text) {
          if (text !== '$') return false
          const $from = view.state.doc.resolve(from)
          const before = $from.parent.textBetween(Math.max(0, $from.parentOffset - 300), $from.parentOffset, undefined, '￼')
          const m = /(?:^|[^\\$])\$([^\s$￼](?:[^$￼]*[^\s$￼])?)$/.exec(before)
          const type = view.state.schema.nodes.math
          if (!m || !type) return false
          const start = from - m[1].length - 1
          view.dispatch(view.state.tr.replaceWith(start, to, type.create({ tex: m[1] })))
          return true
        },
      },
    }),
  ],
}

/** Felt som redigerer TeX, med forhåndsvisning. Enter (uten Shift) eller Esc lukker. */
function TexField({ value, display, onDone }: { value: string; display: boolean; onDone: (tex: string) => void }) {
  const [draft, setDraft] = useState(value)
  const ref = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])
  return (
    <span className="nb-tex" contentEditable={false} onMouseDown={(e) => e.stopPropagation()}>
      <textarea
        ref={ref}
        className="nb-tex-input"
        value={draft}
        rows={display ? 3 : 1}
        spellCheck={false}
        placeholder={display ? 'H(s) = \\frac{1}{1 + s/\\omega_0}' : 'x^2'}
        aria-label="Formel i TeX"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onDone(draft)}
        onKeyDown={(e) => {
          e.stopPropagation()
          if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Escape') {
            e.preventDefault()
            onDone(draft)
          }
        }}
      />
      {draft.trim() && <span className="nb-tex-preview" dangerouslySetInnerHTML={{ __html: tex(draft, display) }} />}
    </span>
  )
}

export const MathInline = createReactInlineContentSpec(
  { type: 'math', propSchema: { tex: { default: '' } }, content: 'none' },
  {
    render: function Render({ inlineContent, updateInlineContent, editor }) {
      const value = inlineContent.props.tex
      const [editing, setEditing] = useState(!value)
      return (
        <span className="nb-math" data-tex={value}>
          <span
            className="nb-math-out"
            title={editor.isEditable ? 'Klikk for å endre' : undefined}
            onClick={() => editor.isEditable && setEditing(true)}
            dangerouslySetInnerHTML={{ __html: value ? tex(value, false) : '<span class="nb-empty">formel</span>' }}
          />
          {editor.isEditable && editing && (
            <TexField
              value={value}
              display={false}
              onDone={(t) => {
                setEditing(false)
                if (t !== value) updateInlineContent({ type: 'math', props: { tex: t.trim() } })
              }}
            />
          )}
        </span>
      )
    },
    // Markdown og kopiering: formelen som $…$.
    toExternalHTML: ({ inlineContent }) => <span>{`$${inlineContent.props.tex}$`}</span>,
    parse: (el) => {
      const t = el.getAttribute('data-tex')
      return el.classList.contains('nb-math') && t != null ? { tex: t } : undefined
    },
  },
  [mathInput],
)

export const FormulaBlock = createReactBlockSpec(
  { type: 'formula', propSchema: { tex: { default: '' } }, content: 'none' },
  {
    render: function Render({ block, editor }) {
      const value = block.props.tex
      const [editing, setEditing] = useState(!value)
      return (
        <div className="nb-formula" data-tex={value}>
          {editor.isEditable && editing ? (
            <TexField
              value={value}
              display
              onDone={(t) => {
                setEditing(false)
                if (t !== value) editor.updateBlock(block, { props: { tex: t.trim() } })
              }}
            />
          ) : (
            <div
              className="nb-formula-out"
              title={editor.isEditable ? 'Klikk for å endre' : undefined}
              onClick={() => editor.isEditable && setEditing(true)}
              dangerouslySetInnerHTML={{ __html: value ? tex(value, true) : '<span class="nb-empty">Tom formel</span>' }}
            />
          )}
        </div>
      )
    },
    toExternalHTML: ({ block }) => <p>{`$$${block.props.tex}$$`}</p>,
    // Notater som dras inn fra samlingen (pages.ts, blocksToHtml).
    parse: (el) => {
      const t = el.getAttribute('data-tex')
      return el.classList.contains('nb-formula') && t != null ? { tex: t } : undefined
    },
  },
)

export const schema = BlockNoteSchema.create({
  blockSpecs: { ...defaultBlockSpecs, formula: FormulaBlock() },
  inlineContentSpecs: { ...defaultInlineContentSpecs, math: MathInline },
})

export type NotesEditor = typeof schema.BlockNoteEditor
