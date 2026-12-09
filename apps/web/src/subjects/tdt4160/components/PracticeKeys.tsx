export function PracticeKeys({ answer = 'fasit' }: { answer?: 'fasit' | 'svar' }) {
  return (
    <p className="ux-keys muted">
      <kbd>F</kbd> {answer} · <kbd>Z</kbd> <kbd>X</kbd> <kbd>C</kbd> vurder · <kbd>N</kbd> neste
    </p>
  )
}
