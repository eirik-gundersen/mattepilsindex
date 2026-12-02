// Utseendet til TDT4160: Windows 98 (standard) eller macOS. Valget ligger i lageret (ui:utseende) og settes som
// data-skin på <html>, så CSS-en (styles.css og macos.css) kan bytte drakt.
import { useEffect } from 'react'
import { store } from './store'

export type Skin = 'win98' | 'macos'
export const skins: { id: Skin; name: string }[] = [
  { id: 'win98', name: 'Windows 98' },
  { id: 'macos', name: 'macOS' },
]
export const SKIN_KEY = 'ui:utseende'

/**
 * Setter utseendet før siden tegnes, så det ikke blinker Windows 98 først. Leser lagerets nøkkel direkte, fordi dette
 * kjører før React og lageret finnes. Formatet er lagerets: «tdt4160:<nøkkel>» med JSON-verdi.
 */
export const skinBootScript = `try{var s=JSON.parse(localStorage.getItem('tdt4160:${SKIN_KEY}'));if(s==='macos')document.documentElement.dataset.skin=s}catch(e){}`

export function useSkin() {
  const [skin, setSkin] = store.useStored<Skin>(SKIN_KEY, 'win98')
  useEffect(() => {
    const root = document.documentElement
    if (skin === 'macos') root.dataset.skin = 'macos'
    else delete root.dataset.skin
    return () => {
      delete root.dataset.skin
    }
  }, [skin])
  return [skin, setSkin] as const
}
