// Egenvurdering. Hvert nivå har farge og egen form (kryss, bølge, hake), og navnet i title/aria-label.
// Filteret på oversikten viser navnene, så formene læres der.
import { useHydrated } from '#/shared/state/store'
import { LEVELS, levelSlug } from '../lib/levels'
import { levelNames, type Level } from '../lib/store'
import { Icon } from './Icon'

export const levelText = (level: Level | undefined) => (level === undefined ? 'Gjenstår' : levelNames[level])
const icon = (level: Level | undefined) => (level === undefined ? 'none' : (`l${level}` as const))

export function LevelIcon({ level }: { level: Level | undefined }) {
  return (
    <span className={`dot lvl-${levelSlug(level)}`} title={levelText(level)}>
      <Icon name={icon(level)} />
      <span className="sr-only">{levelText(level)}</span>
    </span>
  )
}

/** Trykk på det valgte nivået en gang til for å fjerne det. */
export function LevelPicker({ label, level, onChange }: { label: string; level: Level | undefined; onChange: (level: Level | undefined) => void }) {
  const hydrated = useHydrated()
  return (
    <div className="picker" role="group" aria-label={label}>
      {LEVELS.map((l) => (
        <button
          key={l}
          type="button"
          className={`picker-btn lvl-${l}`}
          aria-label={levelNames[l]}
          title={levelNames[l]}
          aria-pressed={hydrated && level === l}
          onClick={() => onChange(level === l ? undefined : l)}
        >
          <Icon name={icon(l)} />
        </button>
      ))}
    </div>
  )
}
