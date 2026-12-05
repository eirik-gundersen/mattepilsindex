// Hvem er på nett: under talekanalen i chatten. Viser de fire første og resten bak «Vis alle».
// Du står først, så de som er på samme fag som deg, så resten alfabetisk.
import { useState, type CSSProperties } from 'react'
import { nameHue, type Person } from './rules'

const VISIBLE = 4

export function Participants({ people, me, subject }: { people: Person[]; me: string; subject: string }) {
  const [expanded, setExpanded] = useState(false)
  if (!people.length) return null
  const rank = (p: Person) => (p.name === me ? 0 : p.from.includes(subject) ? 1 : 2)
  const sorted = [...people].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, 'nb'))
  const shown = expanded ? sorted : sorted.slice(0, VISIBLE)
  const hidden = sorted.length - VISIBLE

  return (
    <section className="lc-p" aria-label="På nett">
      <div className="lc-p-head">
        <strong>På nett</strong>
        <span className="lc-v-count">{people.length}</span>
      </div>
      <ul className="lc-p-list" id="lc-p-list">
        {shown.map((p) => (
          <li key={p.name} className="lc-p-person">
            <span className="lc-p-dot" aria-hidden="true" />
            <b className="lc-name" title={p.name} style={{ '--lc-hue': nameHue(p.name) } as CSSProperties}>
              {p.name}
            </b>
            {p.name === me && <span className="lc-you">(deg)</span>}
            <span className="lc-p-subjects">
              {p.from.map((f) => (
                <span key={f} className={`lc-from${f === subject ? ' lc-p-here' : ''}`}>
                  {f.toUpperCase()}
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      {hidden > 0 && (
        <button type="button" className="lc-p-more" aria-expanded={expanded} aria-controls="lc-p-list" onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Vis færre' : `Vis alle (${hidden} til)`}
        </button>
      )}
    </section>
  )
}
