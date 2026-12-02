// Knappen «Formater i LaTeX» ved et tekstfelt. Sender teksten til /api/latex og bytter den ut med svaret.
// Etterpå blir knappen «Angre» til man skriver noe selv, så man alltid kan få tilbake det man skrev.
import { useState } from 'react'
import { MAX_LATEX_INPUT, type LatexResponse } from './prompt'

const errors: Record<Extract<LatexResponse, { error: string }>['error'], string> = {
  empty: 'AI-kvoten for i dag er brukt opp. Prøv igjen i morgen.',
  limit: 'Du har formatert mye nå. Vent litt.',
  'too-long': `Teksten er for lang (maks ${MAX_LATEX_INPUT} tegn).`,
  unfaithful: 'AI-en endret mer enn formlene, så teksten er urørt. Prøv igjen.',
  error: 'Kunne ikke formatere nå. Prøv igjen senere.',
}

/** Formaterer tekst. Gir den nye teksten, eller en feilmelding på norsk. */
export async function formatLatex(text: string): Promise<{ text: string } | { error: string }> {
  if (text.length > MAX_LATEX_INPUT) return { error: errors['too-long'] }
  try {
    const res = await fetch('/api/latex', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })
    const body = (await res.json()) as LatexResponse
    return 'text' in body ? body : { error: errors[body.error] ?? errors.error }
  } catch {
    return { error: errors.error }
  }
}

type Props = { value: string; onChange: (text: string) => void; className?: string; disabled?: boolean }

export function LatexButton({ value, onChange, className = 'btn', disabled }: Props) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [undo, setUndo] = useState<{ before: string; after: string } | null>(null)
  const canUndo = undo !== null && undo.after === value

  async function run() {
    setError('')
    if (canUndo) {
      onChange(undo.before)
      setUndo(null)
      return
    }
    const before = value
    setBusy(true)
    const r = await formatLatex(before)
    setBusy(false)
    if ('error' in r) return setError(r.error)
    if (r.text === before) return setError('Fant ingen matte å formatere.')
    onChange(r.text)
    setUndo({ before, after: r.text })
  }

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={disabled || busy || (!canUndo && !value.trim())}
        onClick={run}
        title={canUndo ? 'Få tilbake teksten slik du skrev den' : 'Gjør matte i teksten om til LaTeX med AI. Resten står urørt.'}
      >
        {busy ? 'Formaterer …' : canUndo ? 'Angre LaTeX' : 'Formater i LaTeX'}
      </button>
      {error && (
        <span className="small muted" role="status">
          {error}
        </span>
      )}
    </>
  )
}
