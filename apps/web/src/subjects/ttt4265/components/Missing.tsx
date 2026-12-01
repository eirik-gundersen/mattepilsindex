// Vises når en id i adressen ikke finnes.
import { Link } from '@tanstack/react-router'

export function Missing() {
  return (
    <main className="wrap page">
      <h1 className="h2">Fant ikke siden</h1>
      <p>
        <Link to="/ttt4265">Til oversikten</Link>
      </p>
    </main>
  )
}
