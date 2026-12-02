// Snapshot av en notatside som deles i live chat: en frossen kopi av siden slik den var da den ble sendt.
// Notatsidene (src/shared/notebook) lager snapshoten og viser den. Chatten (LiveChat) sender, lagrer og lister den.
import type { ComponentType } from 'react'

/**
 * Siden slik den sendes. `blocks` er BlockNote-JSON. Bilder er bakt inn som data:-URL-er i `props.url`
 * (nedskalert), aldri som «fil:<id>», for de filene finnes bare i avsenderens nettleser.
 */
export type SnapshotPage = { title: string; icon?: string; blocks: unknown[] }

/** Største snapshot i byte (JSON). Workers tar maks 1 MiB per WebSocket-melding. */
export const MAX_SNAPSHOT_BYTES = 900_000

const SHARE = 'chat:share'

/** Ber chatten sende en snapshot. Chatten åpner seg og sier fra om det gikk. */
export function shareToChat(page: SnapshotPage) {
  window.dispatchEvent(new CustomEvent<SnapshotPage>(SHARE, { detail: page }))
}

export function onShareToChat(fn: (page: SnapshotPage) => void) {
  const h = (e: Event) => fn((e as CustomEvent<SnapshotPage>).detail)
  window.addEventListener(SHARE, h)
  return () => window.removeEventListener(SHARE, h)
}

/** Det notatsidene gir chatten, så den kan vise en snapshot og kopiere den inn i egne notater. */
export type SnapshotTools = {
  /** Viser siden skrivebeskyttet. Lastes bare i nettleseren. */
  Viewer: ComponentType<{ page: SnapshotPage }>
  /** Lager en ny notatside fra snapshoten og gir adressen til den (intern sti, f.eks. '/tdt4160/notater/abc'). */
  copy: (page: SnapshotPage) => Promise<string>
}
