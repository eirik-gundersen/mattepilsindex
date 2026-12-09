// Sidenotater: marker tekst og noter til den, eller trykk N (`shortcut`) hvor som helst. Ligger i layouten til faget, så
// panelet står åpent mens man bytter side. Selve panelet lastes først når det åpnes: faget sender med `Panel`, laget
// med lazyFresh fra en fil som bruker NotesPanel.tsx, og `loadPanel`, som henter den på forhånd. Knappen i hjørnet kan
// dras og skjules (Tab.tsx).
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentType } from 'react'
import { useHydrated } from '#/shared/state/store'
import { NoteIcon } from './Icon'
import { quoteToHtml } from './noteFormat'
import { EMPTY_DRAFT, type Draft, type SideNote, type SideNotesApi } from './notes'
import type { PanelProps } from './NotesPanel'
import { captureQuote, findQuote, flatten } from './quote'
import { reveal } from './reveal'
import { NotesTab } from './Tab'

/** Hvor man er. */
export type Place = {
  /** Siden man er på, f.eks. «/ov». */
  route: string
  /** Siden notatene gjelder. Under øving kan det være temaet man har foran seg. */
  page: string
  /** Notatene om siden er skjult, f.eks. i en runde uten hjelpemidler. */
  locked: boolean
  /** Kortet i hjørnet viser ikke utdrag av notatene, f.eks. under øving, så det ikke røper noe. */
  quiet?: boolean
}

type Props = {
  api: SideNotesApi
  place: Place
  Panel: ComponentType<PanelProps>
  loadPanel: () => Promise<unknown>
  /** Går til en intern sti. Faget bruker sin egen useNavigate, så stiene er typet der. */
  go: (path: string) => void
  /** Innholdet som kan markeres og noteres til. */
  root?: string
  /** Tasten som åpner notatene (uten Ctrl, Alt, Shift eller ⌘). */
  shortcut?: string
}

const isNarrow = () => matchMedia('(max-width: 44rem)').matches
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

export function SideNotes({ api, place, Panel, loadPanel, go, root = '#innhold main', shortcut = 'n' }: Props) {
  const hydrated = useHydrated()
  const all = api.useNotes()
  // I en runde uten hjelpemidler vises ikke notatene om temaet noe sted.
  const notes = place.locked ? all.filter((n) => n.page !== place.page) : all
  const here = notes.filter((n) => n.page === place.page && !n.done)
  const key = shortcut.toUpperCase()

  const [open, setOpen] = useState(false)
  const [draft, setDraft] = api.store.useStored<Draft>('ui:notat-utkast', EMPTY_DRAFT)
  const [active, setActive] = useState<string | null>(null)
  const [target, setTarget] = useState<SideNote | null>(null)
  const [lost, setLost] = useState<string | null>(null)
  const [focus, setFocus] = useState(0)
  const tab = useRef<HTMLButtonElement>(null)

  const show = useCallback(() => {
    setOpen(true)
    setFocus((n) => n + 1)
  }, [])
  const close = useCallback(() => {
    setOpen(false)
    // Knappen finnes først etter neste opptegning.
    requestAnimationFrame(() => tab.current?.focus({ preventScroll: true }))
  }, [])

  // Layouten gir plass til panelet, så det ikke dekker det man leser.
  useEffect(() => {
    document.documentElement.classList.toggle('notes-open', open)
    return () => document.documentElement.classList.remove('notes-open')
  }, [open])

  const marks = useMarks(root, notes, place.page, active)
  const selected = useSelection(root, place.page)

  const quote = useCallback(
    (how: 'mark' | 'note') => {
      const s = selected.read()
      if (!s) return false
      if (how === 'mark') api.addNote({ text: '', ...s }, place.page)
      else {
        setDraft((d) => ({ text: d.text, ...s }))
        show()
      }
      getSelection()?.removeAllRanges()
      selected.clear()
      return true
    },
    [api, selected, setDraft, show, place.page],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== shortcut || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      if (!quote('note')) show()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [quote, show, shortcut])

  // Trykk på markert tekst åpner notatet.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!getSelection()?.isCollapsed || (e.target as Element).closest('a, button, summary, input, textarea, label, .sn')) return
      const id = marks.at(e.clientX, e.clientY)
      if (!id) return
      setActive(id)
      setOpen(true)
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [marks])

  // Gå til et sitat: bytt side om nødvendig, vent til teksten er der, rull dit og vis den tydelig.
  function goTo(n: SideNote) {
    setLost(null)
    setActive(n.id)
    if (isNarrow()) setOpen(false)
    // I øvingen kan teksten stå på siden man er på.
    if (n.page !== place.route && !marks.locate(n)) go(api.pathOf(n.page))
    setTarget(n)
  }
  useEffect(() => {
    if (!target || (target.page !== place.page && target.page !== place.route)) return
    let tries = 0
    const id = setInterval(() => {
      const el = target.quote ? marks.locate(target)?.startContainer : target.section && document.getElementById(target.section)
      const box = el instanceof Element ? el : el ? el.parentElement : undefined
      if (box) {
        box.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' })
        setTarget(null)
      } else if (!target.quote && !target.section) setTarget(null)
      else if (tries++ === 1) reveal(target.section)
      else if (tries > 15) {
        if (target.quote) setLost(target.id)
        setTarget(null)
      }
    }, 100)
    return () => clearInterval(id)
  }, [target, place.page, place.route, marks])

  // Fra notatoversikten: vis et notat der det hører til.
  const [pending, setPending] = api.store.useStored<string | null>('ui:vis-notat', null)
  useEffect(() => {
    if (!pending || !hydrated) return
    setPending(null)
    const n = notes.find((x) => x.id === pending)
    if (!n) return
    setOpen(true)
    goTo(n)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, hydrated])

  // Uthevingen av det aktive notatet varer bare en stund.
  useEffect(() => {
    if (!active || target) return
    const id = setTimeout(() => setActive(null), 3000)
    return () => clearTimeout(id)
  }, [active, target])

  if (!hydrated) return null
  return (
    <>
      {selected.at && (
        <div className="sn sn-pop" role="toolbar" aria-label="Markert tekst" style={{ left: selected.at.x, top: selected.at.y }} onPointerDown={(e) => e.preventDefault()}>
          <button type="button" onClick={() => quote('mark')}>
            <NoteIcon name="marker" /> Marker
          </button>
          <button type="button" onClick={() => quote('note')} onPointerEnter={loadPanel}>
            <NoteIcon name="edit" /> Noter <kbd>{key}</kbd>
          </button>
        </div>
      )}
      {open ? (
        <Suspense>
          <Panel
            notes={notes}
            page={place.page}
            locked={place.locked}
            draft={draft}
            setDraft={setDraft}
            active={active}
            lost={lost}
            focus={focus}
            shortcut={shortcut}
            onGoTo={goTo}
            onHover={setActive}
            onClose={close}
          />
        </Suspense>
      ) : (
        <NotesTab api={api} tabRef={tab} shortcut={shortcut} title={`Notater (${key})`} onOpen={show} onPointerEnter={loadPanel}>
          <span className="sn-tab-head">
            <NoteIcon name="edit" />
            Notater
            {here.length > 0 && <span className="sn-n">{here.length}</span>}
            <span className="sr-only">på denne siden</span>
          </span>
          {here.length > 0 && !place.quiet && (
            <span className="sn-mini" aria-hidden="true">
              {here.slice(0, 3).map((n) => (
                <span key={n.id} className={n.text ? undefined : 'sn-mini-quote'} dangerouslySetInnerHTML={{ __html: quoteToHtml((n.text || n.quote || '').split('\n')[0]) }} />
              ))}
              {here.length > 3 && <span className="muted">+ {here.length - 3} til</span>}
            </span>
          )}
        </NotesTab>
      )}
    </>
  )
}

/** Uthever sitatene på siden med CSS Custom Highlight API, så DOM-en (som React eier) ikke endres. */
function useMarks(root: string, notes: SideNote[], page: string, active: string | null) {
  const found = useRef<{ id: string; range: Range }[]>([])
  const latest = useRef({ notes, page, active })
  latest.current = { notes, page, active }

  const locate = useCallback(
    (n: SideNote) => {
      const el = document.querySelector(root)
      return el && n.quote ? findQuote(flatten(el), { quote: n.quote, before: n.before ?? '' }) : undefined
    },
    [root],
  )

  const draw = useCallback(() => {
    const el = document.querySelector(root)
    // Et kort i øvingen viser innhold fra et tema, selv om siden er en annen.
    const pages = new Set([latest.current.page, ...[...(el?.querySelectorAll('[data-note-page]') ?? [])].map((e) => e.getAttribute('data-note-page'))])
    const wanted = latest.current.notes.filter((n) => n.quote && !n.done && pages.has(n.page))
    const flat = el && wanted.length ? flatten(el) : undefined
    found.current = flat
      ? wanted.flatMap((n) => {
          const range = findQuote(flat, { quote: n.quote!, before: n.before ?? '' })
          return range ? [{ id: n.id, range }] : []
        })
      : []
    paint(found.current, latest.current.active)
  }, [root])

  useEffect(draw, [notes, page, draw])
  useEffect(() => paint(found.current, active), [active])

  // Svar som åpnes, og sider som kommer inn etter navigering.
  useEffect(() => {
    const el = document.getElementById('innhold')
    if (!el) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new MutationObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(draw, 80)
    })
    observer.observe(el, { childList: true, subtree: true })
    return () => {
      clearTimeout(timer)
      observer.disconnect()
      paint([], null)
    }
  }, [draw])

  const at = useCallback(
    (x: number, y: number) =>
      found.current.find(({ range }) => [...range.getClientRects()].some((r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom))?.id,
    [],
  )
  return useMemo(() => ({ locate, at }), [locate, at])
}

function paint(marks: { id: string; range: Range }[], active: string | null) {
  if (typeof CSS === 'undefined' || !('highlights' in CSS)) return
  const put = (name: string, list: Range[]) => (list.length ? CSS.highlights.set(name, new Highlight(...list)) : CSS.highlights.delete(name))
  put('notat', marks.filter((m) => m.id !== active).map((m) => m.range))
  put('notat-aktiv', marks.filter((m) => m.id === active).map((m) => m.range))
}

type Selected = { quote: string; before: string; page: string; section?: string }

/** Markert tekst i innholdet, og hvor knappene skal stå. */
function useSelection(root: string, page: string) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const current = useRef(page)
  current.current = page

  const range = useCallback(() => {
    const s = getSelection()
    const el = document.querySelector(root)
    if (!s || s.isCollapsed || !s.rangeCount || !el) return undefined
    const r = s.getRangeAt(0)
    const inside = r.commonAncestorContainer instanceof Element ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement
    return inside && el.contains(inside) && !inside.closest('textarea, input, nav') ? { r, root: el, el: inside } : undefined
  }, [root])

  const read = useCallback((): Selected | undefined => {
    const s = range()
    const q = s && captureQuote(s.root, s.r)
    if (!q) return undefined
    const answer = s.el.closest('[id^="svar-"]')?.id
    return {
      ...q,
      page: s.el.closest('[data-note-page]')?.getAttribute('data-note-page') ?? current.current,
      section: answer ?? s.el.closest('section[aria-labelledby]')?.getAttribute('aria-labelledby') ?? undefined,
    }
  }, [range])
  const clear = useCallback(() => setAt(null), [])

  useEffect(() => {
    let down = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const update = () => {
      clearTimeout(timer)
      timer = setTimeout(() => {
        if (down) return
        const s = range()
        if (!s || !captureQuote(s.root, s.r)) return setAt(null)
        const box = s.r.getBoundingClientRect()
        const width = document.documentElement.clientWidth
        const x = Math.min(Math.max(box.left + box.width / 2, 110), width - 110)
        // Under markeringen. Er slutten utenfor skjermen, står knappene nederst i det man ser.
        const bar = isNarrow() ? 120 : 56
        setAt({ x: x + scrollX, y: Math.min(box.bottom + 8, innerHeight - bar) + scrollY })
      }, 180)
    }
    const onDown = (e: PointerEvent) => {
      down = true
      if (!(e.target as Element).closest?.('.sn-pop')) setAt(null)
    }
    const onUp = () => {
      down = false
      update()
    }
    document.addEventListener('selectionchange', update)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('pointerup', onUp)
    document.addEventListener('pointercancel', onUp)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('selectionchange', update)
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('pointerup', onUp)
      document.removeEventListener('pointercancel', onUp)
    }
  }, [range])

  return { at, read, clear }
}
