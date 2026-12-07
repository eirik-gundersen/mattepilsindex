// «Bytt brukernavn» i bunnteksten til et fag. Knappen ber chatten (LiveChat) åpne dialogen, for det er chatten som er
// koblet til serveren og vet hva du heter. Utseendet (.fb / .fb-btn) er det samme som «Tilbakemelding».
const RENAME = 'chat:rename'

export function requestRename() {
  window.dispatchEvent(new Event(RENAME))
}

export function onRenameRequest(fn: () => void) {
  window.addEventListener(RENAME, fn)
  return () => window.removeEventListener(RENAME, fn)
}

export function RenameButton() {
  return (
    <div className="fb">
      <button type="button" className="fb-btn" aria-haspopup="dialog" onClick={requestRename}>
        Bytt brukernavn
      </button>
    </div>
  )
}
