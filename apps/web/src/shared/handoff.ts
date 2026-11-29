// Flytting av lokal fremgang fra en gammel adresse (ttk.mattepils.no) til en ny (ttk4115.mattepils.no).
// localStorage følger adressen, så den gamle siden pakker alle nøkler med fagets prefiks som base64
// og sender dem i #flytt=… til den nye. Den nye tar dem bare imot hvis den ikke har egne data ennå.
// Ingen komprimering: mottakeren må lese synkront før appen rekker å skrive egne nøkler.

const HASH = 'flytt='

/** HTML-siden den gamle adressen svarer med. `code` er både fagkode og nøkkelprefiks i localStorage. */
export function handoffPage(code: string, target: string) {
  const script = `(() => {
  const P = ${JSON.stringify(`${code}:`)}, target = ${JSON.stringify(target)}
  try {
    const data = {}
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && k.startsWith(P)) data[k.slice(P.length)] = localStorage.getItem(k)
    }
    if (Object.keys(data).length) {
      let bin = ''
      for (const b of new TextEncoder().encode(JSON.stringify(data))) bin += String.fromCharCode(b)
      const b64 = btoa(bin).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/, '')
      location.replace(target + '#${HASH}' + b64)
      return
    }
  } catch {}
  location.replace(target)
})()`
  return `<!doctype html><html lang="nb"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Flytter …</title><meta name="robots" content="noindex"></head>
<body style="font-family:system-ui,sans-serif;padding:3rem 1rem;text-align:center">
<p>Siden har flyttet til <a href="${target}">${new URL(target).host}</a>. Fremgangen din blir med.</p>
<script>${script}</script></body></html>`
}

/**
 * Kjøres synkront i nettleseren på den nye adressen, før appen leser eller skriver state (kall den fra
 * toppen av fagets store-modul). Skriver nøklene fra #flytt=… inn i localStorage hvis faget ikke har
 * data her fra før. Returnerer true hvis noe ble tatt imot.
 */
export function receiveHandoff(prefix: string): boolean {
  if (typeof window === 'undefined' || !location.hash.startsWith(`#${HASH}`)) return false
  const b64 = location.hash.slice(HASH.length + 1)
  history.replaceState(history.state, '', location.pathname + location.search)
  try {
    for (let i = 0; i < localStorage.length; i++) if (localStorage.key(i)?.startsWith(prefix)) return false
    const bin = atob(b64.replace(/-/g, '+').replace(/_/g, '/'))
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as Record<string, unknown>
    for (const [k, v] of Object.entries(data)) if (typeof v === 'string') localStorage.setItem(prefix + k, v)
    return true
  } catch {
    return false
  }
}
