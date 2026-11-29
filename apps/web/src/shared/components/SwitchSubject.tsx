import { Link } from '@tanstack/react-router'

/** Lenke til forsiden som alltid viser fagmenyen, også når et fag er husket. */
export function SwitchSubject({ className }: { className?: string }) {
  return (
    <Link to="/" search={{ velg: true }} className={className}>
      Bytt fag
    </Link>
  )
}
