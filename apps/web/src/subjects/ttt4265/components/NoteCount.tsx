import { Icon } from './Icon'

/** Antall notater, på kort og i innholdsfortegnelser. Viser ingenting når det ikke er noen. */
export function NoteCount({ n }: { n: number | undefined }) {
  if (!n) return null
  return (
    <span className="note-count" title={n === 1 ? '1 notat' : `${n} notater`}>
      <Icon name="edit" /> <span aria-hidden="true">{n}</span>
      <span className="sr-only">{n === 1 ? '1 notat' : `${n} notater`}</span>
    </span>
  )
}
