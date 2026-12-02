export function PracticeKeys({ answer = 'fasit' }: { answer?: 'fasit' | 'svar' }) {
  return (
    <p className="ux-keys muted">
      <kbd>F</kbd> {answer} · <kbd>1</kbd>–<kbd>3</kbd> vurder · <kbd>N</kbd> neste
    </p>
  )
}
