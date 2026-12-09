/** Tastene i øvingen (lib/practice-shortcuts.ts). Flashkortene snur med mellomrom og blar med piltastene. */
export function PracticeKeys({ answer = 'fasit', flashcards = false }: { answer?: 'fasit' | 'svar'; flashcards?: boolean }) {
  if (flashcards)
    return (
      <p className="ux-keys muted">
        <kbd>Mellomrom</kbd> vis svar · <kbd>Z</kbd> <kbd>X</kbd> <kbd>C</kbd> kan ikke, usikker, kan · <kbd>←</kbd> <kbd>→</kbd> forrige, neste
      </p>
    )
  return (
    <p className="ux-keys muted">
      <kbd>F</kbd> {answer} · <kbd>Z</kbd> <kbd>X</kbd> <kbd>C</kbd> vurder · <kbd>N</kbd> neste
    </p>
  )
}
