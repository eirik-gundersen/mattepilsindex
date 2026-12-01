// Fremgangen som et lavpassfilter: temaene man kan, glir opp på platået. Se lib/filterMap.ts.
// Bevegelsen starter der figuren sto sist, så temaet man nettopp vurderte flytter seg når man kommer tilbake.
// Kurven er SVG som strekkes, punktene er HTML, så begge er like skarpe i alle bredder.
import { Link } from '@tanstack/react-router'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useHydrated } from '#/shared/state/store'
import { topics } from '../data/topics'
import { filterState, gain, type FilterState } from '../lib/filterMap'
import { levelSlug, useTopicLevels } from '../lib/levels'
import { levelText } from './Level'

const ids = topics.map((t) => t.id)
type Frame = { fc: number; n: number; x: number[] }
const frameOf = (s: FilterState): Frame => ({ fc: s.fc, n: s.n, x: ids.map((id) => s.pos[id]) })
const START = frameOf(filterState(ids, {}))

// Der figuren sto sist i denne fanen. Deles av alle visningene.
let last = START

const ease = (t: number) => 1 - (1 - t) ** 3
const mix = (a: number, b: number, t: number) => a + (b - a) * t

function useFrame(target: FilterState): Frame {
  const hydrated = useHydrated()
  const [frame, setFrame] = useState(START)
  const current = useRef(START)
  const to = frameOf(target)
  const key = [to.fc, to.n, ...to.x].join('|')

  useEffect(() => {
    if (!hydrated) return
    const from = current.current === START ? last : current.current
    const show = (f: Frame) => {
      current.current = last = f
      setFrame(f)
    }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return show(to)
    const t0 = performance.now()
    let id = requestAnimationFrame(function step(now) {
      const t = Math.min(1, Math.max(0, (now - t0) / 900))
      const k = ease(t)
      show(t === 1 ? to : { fc: mix(from.fc, to.fc, k), n: mix(from.n, to.n, k), x: to.x.map((v, i) => mix(from.x[i], v, k)) })
      if (t < 1) id = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(id)
    // key dekker alt i to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hydrated])

  return frame
}

const N = 120

/** `current` fremhever ett tema og gir den lave varianten. */
export function FilterMap({ current }: { current?: string }) {
  const levels = useTopicLevels()
  const target = useMemo(() => filterState(ids, levels), [levels])
  const { fc, n, x } = useFrame(target)
  const small = current !== undefined

  const curve = Array.from({ length: N + 1 }, (_, i) => `${((100 * i) / N).toFixed(2)} ${(100 * (1 - gain(i / N, fc, n))).toFixed(2)}`).join('L')

  return (
    <div className={`fmap${small ? ' fmap-small' : ''}`} role="group" aria-label={`${target.known} av ${ids.length} temaer i passbåndet`}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="fmap-area" d={`M0 100L${curve}L100 100Z`} />
        <path className="fmap-curve" d={`M${curve}`} />
      </svg>
      {topics.map((t, i) => {
        const on = t.id === current
        const name = t.title.replace(/\$/g, '')
        return (
          <Link
            key={t.id}
            to="/ttt4265/tema/$id"
            params={{ id: t.id }}
            className={`fmap-dot lvl-${levelSlug(levels[t.id])}${on ? ' on' : ''}`}
            style={{ left: `${(100 * x[i]).toFixed(2)}%`, top: `${(100 * (1 - gain(x[i], fc, n))).toFixed(2)}%` }}
            aria-label={`${t.id}. ${name}: ${levelText(levels[t.id])}`}
            aria-current={on ? 'true' : undefined}
            tabIndex={small ? -1 : undefined}
          >
            <span className="fmap-tip" data-side={x[i] > 0.75 ? 'left' : x[i] < 0.25 ? 'right' : undefined} aria-hidden="true">
              <b>{t.id}</b> {name}
            </span>
          </Link>
        )
      })}
    </div>
  )
}
