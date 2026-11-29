import { useEffect, useState } from 'react'
import type { Store } from '#/shared/state/store'

/** Varsler hvis nettleseren ikke lar faget lagre (privat modus), og ber om varig lagring. */
export function StorageWarning({ store }: { store: Store }) {
  const [ok, setOk] = useState(true)
  useEffect(() => {
    setOk(store.available())
    try {
      navigator.storage?.persist?.()
    } catch {}
  }, [store])
  if (ok) return null
  return (
    <div role="alert" style={{ padding: '0.5rem 1rem', textAlign: 'center', fontSize: '0.875rem', background: '#fbe5e2', color: '#c0392b' }}>
      Nettleseren lagrer ikke data (privat modus?). Fremgangen forsvinner når fanen lukkes.
    </div>
  )
}
