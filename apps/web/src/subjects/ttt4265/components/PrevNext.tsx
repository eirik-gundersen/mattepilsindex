// Forrige/neste nederst på en side. Lenkene lages av siden, så stiene er typesjekket.
import type { ReactNode } from 'react'

export function PrevNext({ prev, next, label }: { prev: ReactNode; next: ReactNode; label: string }) {
  return (
    <nav className="prevnext" aria-label={label}>
      <div>{prev}</div>
      <div>{next}</div>
    </nav>
  )
}
