export function PracticeKeys({ answer = 'fasit' }: { answer?: 'fasit' | 'svar' }) {
  return (
    <p className="ux-keys muted">
      <kbd>Mellomrom</kbd> / <kbd>F</kbd> {answer} · <kbd>1</kbd> Kan ikke · <kbd>2</kbd> Usikker · <kbd>3</kbd> Kan · <kbd>N</kbd> / <kbd>→</kbd> neste
    </p>
  )
}
