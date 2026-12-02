// Byggeklossene i retrodesignet: vindu, nivåvelger, fremdriftslinje.
import type { ReactNode } from 'react'
import { Icon, type IconName } from './Icon'
import { levelNames, levelSlug, type Level } from '../lib/store'

/** Et vindu med tittellinje. `as="h1"` på sidens hovedvindu. Knappene oppe til høyre er pynt. */
export function Win({
  title,
  icon,
  as: H = 'h2',
  children,
  className = '',
  bodyClass = '',
  menu,
  status,
  id,
  dim,
}: {
  title: ReactNode
  icon?: IconName
  as?: 'h1' | 'h2' | 'h3'
  children: ReactNode
  className?: string
  bodyClass?: string
  menu?: ReactNode
  status?: ReactNode[]
  id?: string
  dim?: boolean
}) {
  return (
    <section className={`win ${dim ? 'dim' : ''} ${className}`} id={id}>
      <div className="win-title">
        {icon && <Icon name={icon} />}
        <H className="title">{title}</H>
        <span className="win-ctl" aria-hidden="true">
          <span>_</span>
          <span>□</span>
          <span>×</span>
        </span>
      </div>
      {menu && <div className="win-menu">{menu}</div>}
      <div className={`win-body ${bodyClass}`}>{children}</div>
      {status && (
        <div className="win-status">
          {status.map((s, i) => (
            <span key={i}>{s}</span>
          ))}
        </div>
      )}
    </section>
  )
}

export function Dot({ level, title }: { level: Level | undefined; title?: string }) {
  return <i className={`dot lvl-${levelSlug(level)}`} title={title ?? (level === undefined ? 'Ikke vurdert' : levelNames[level])} />
}

const order: Level[] = [0, 1, 2]

/** Kan ikke / Usikker / Kan. Trykk på valgt nivå igjen for å fjerne vurderingen. */
export function LevelPicker({ level, onChange, label, disabled }: { level: Level | undefined; onChange: (l: Level | undefined) => void; label: string; disabled?: boolean }) {
  return (
    <div className="lvl-pick" role="group" aria-label={label}>
      {order.map((l) => (
        <button
          key={l}
          type="button"
          className="btn btn-sm"
          aria-pressed={level === l}
          disabled={disabled}
          onClick={() => onChange(level === l ? undefined : l)}
        >
          <Dot level={l} />
          {levelNames[l]}
        </button>
      ))}
    </div>
  )
}

export function Progress({ done, total, label }: { done: number; total: number; label?: string }) {
  const pct = total ? Math.round((done / total) * 100) : 0
  return (
    <div className="row" style={{ flexWrap: 'nowrap' }}>
      <div className="pbar" style={{ flex: 1 }} role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-label={label}>
        <i style={{ width: `${pct}%` }} />
      </div>
      <span className="pbar-label">
        {done}/{total}
      </span>
    </div>
  )
}

/** Telleren nederst: sifre som på en gammel besøksteller. */
export function Counter({ n }: { n: number }) {
  const digits = String(n).padStart(6, '0').split('')
  return (
    <span className="counter" role="img" aria-label={`${n} besøk`}>
      {digits.map((d, i) => (
        <b key={i}>{d}</b>
      ))}
    </span>
  )
}
