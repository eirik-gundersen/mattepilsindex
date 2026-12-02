import { useSyncExternalStore } from 'react'

export function useDark() {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia('(prefers-color-scheme: dark)')
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia('(prefers-color-scheme: dark)').matches,
    () => false,
  )
}
