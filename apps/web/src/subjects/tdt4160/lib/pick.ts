// Trekker tilfeldig, men oftest det du ikke kan ennå. Brukes av øvingen og flashkortene.
import type { Level } from './store'

export function pickWeighted<T>(list: T[], level: (t: T) => Level | undefined, avoid?: T): T | undefined {
  const pool = list.length > 1 && avoid ? list.filter((t) => t !== avoid) : list
  const weight = (t: T) => ({ 0: 6, 1: 4, 2: 1 } as const)[level(t) ?? 0] + (level(t) === undefined ? 2 : 0)
  const sum = pool.reduce((n, t) => n + weight(t), 0)
  let r = Math.random() * sum
  for (const t of pool) if ((r -= weight(t)) < 0) return t
  return pool[0]
}
