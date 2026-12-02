// Sidenotater: marker tekst og noter til den, eller trykk N hvor som helst. Ligger i layouten, så panelet står åpent
// mens man bytter side. Selve panelet (NotesPanel) lastes først når det åpnes.
import { useLocation, useNavigate } from '@tanstack/react-router'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { lazyFresh } from '#/shared/staleChunks'
import { useHydrated } from '#/shared/state/store'
import type { Deck } from '../lib/deck'
import { addNote, EMPTY_DRAFT, migrateTopicNotes, pageOf, pathOf, useNotes, type Draft, type SideNote } from '../lib/notes'
import { quoteToHtml } from '../lib/noteFormat'
import type { Round } from '../lib/oral'
import { captureQuote, findQuote, flatten } from '../lib/quote'
import { reveal } from '../lib/reveal'
import { store } from '../lib/store'
import { Icon } from './Icon'

const loadPanel = () => import('./NotesPanel')
const NotesPanel = lazyFresh(loadPanel)

const content = () => document.querySelector('#innhold main')
const isNarrow = () => matchMedia('(max-width: 44rem)').matches
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Siden notatene gjelder. Under øving er det temaet man har foran seg. I en muntlig runde er notatene om temaet
 * skjult (`locked`) til fasiten vises.
 */
function usePlace() {
  const route = useLocation({ select: (l) => pageOf(l.pathname) })
  const cards = useLocation({ select: (l) => 'modus' in l.search && l.search.modus === 'sporsmal' })
  const [round] = store.useStored<Round | null>('ui:runde', null)
  const [deck] = store.useStored<Deck | null>('ui:bunke', null)
  const hydrated = useHydrated()
  if (!hydrated || route !== '/ov') return { route, page: route, locked: false }
  if (cards) {
    const topic = deck?.order[deck.pos]?.split('.')[0]
    return { route, page: topic ? `/tema/${topic}` : route, locked: false }
  }
  return round ? { route, page: `/tema/${round.topic}`, locked: round.phase !== 'review' } : { route, page: route, locked: false }
}

export function SideNotes() {
  const hydrated = useHydrated()
  const place = usePlace()
  const all = useNotes()
  // I en runde uten hjelpemidler vises ikke notatene om temaet noe sted.
  const notes = place.locked ? all.filter((n) => n.page !== place.page) : all
  const here = notes.filter((n) => n.page === place.page && !n.done)

  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = store.useStored<Draft>('ui:notat-utkast', EMPTY_DRAFT)
  const [active, setActive] = useState<string | null>(null)
  const [target, setTarget] = useState<SideNote | null>(null)
  const [lost, setLost] = useState<string | null>(null)
  const [focus, setFocus] = useState(0)
  const tab = useRef<HTMLButtonElement>(null)

  useEffect(migrateTopicNotes, [])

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

  const marks = useMarks(notes, place.page, active)
  const selected = useSelection(place.page)

  const quote = useCallback(
    (how: 'mark' | 'note') => {
      const s = selected.read()
      if (!s) return false
      if (how === 'mark') addNote({ text: '', ...s }, place.page)
      else {
        setDraft((d) => ({ text: d.text, ...s }))
        show()
      }
      getSelection()?.removeAllRanges()
      selected.clear()
      return true
    },
    [selected, setDraft, show, place.page],
  )

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return
      if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      if (!quote('note')) show()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [quote, show])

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
    if (n.page !== place.route && !marks.locate(n)) navigate({ to: pathOf(n.page) as '/ttt4265' })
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
  const [pending, setPending] = store.useStored<string | null>('ui:vis-notat', null)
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
            <Icon name="marker" /> Marker
          </button>
          <button type="button" onClick={() => quote('note')} onPointerEnter={loadPanel}>
            <Icon name="edit" /> Noter <kbd>N</kbd>
          </button>
        </div>
      )}
      {open ? (
        <Suspense>
          <NotesPanel
            notes={notes}
            page={place.page}
            locked={place.locked}
            draft={draft}
            setDraft={setDraft}
            active={active}
            lost={lost}
            focus={focus}
            onGoTo={goTo}
            onHover={setActive}
            onClose={close}
          />
        </Suspense>
      ) : (
        <button ref={tab} type="button" className="sn sn-tab" aria-expanded={false} onClick={show} onPointerEnter={loadPanel} title="Notater (N)">
          <span className="sn-tab-head">
            <Icon name="edit" />
            Notater
            {here.length > 0 && <span className="sn-n">{here.length}</span>}
            <span className="sr-only">på denne siden</span>
          </span>
          {/* Ikke under øving: der skal notatene ikke røpe noe av seg selv. */}
          {here.length > 0 && place.route !== '/ov' && (
            <span className="sn-mini" aria-hidden="true">
              {here.slice(0, 3).map((n) => (
                <span key={n.id} className={n.text ? undefined : 'sn-mini-quote'} dangerouslySetInnerHTML={{ __html: quoteToHtml((n.text || n.quote || '').split('\n')[0]) }} />
              ))}
              {here.length > 3 && <span className="muted">+ {here.length - 3} til</span>}
            </span>
          )}
        </button>
      )}
    </>
  )
}

/** Uthever sitatene på siden med CSS Custom Highlight API, så DOM-en (som React eier) ikke endres. */
function useMarks(notes: SideNote[], page: string, active: string | null) {
  const found = useRef<{ id: string; range: Range }[]>([])
  const latest = useRef({ notes, page, active })
  latest.current = { notes, page, active }

  const locate = useCallback((n: SideNote) => {
    const root = content()
    return root && n.quote ? findQuote(flatten(root), { quote: n.quote, before: n.before ?? '' }) : undefined
  }, [])

  const draw = useCallback(() => {
    const root = content()
    // Et kort i øvingen viser innhold fra et tema, selv om siden er en annen.
    const pages = new Set([latest.current.page, ...[...(root?.querySelectorAll('[data-note-page]') ?? [])].map((e) => e.getAttribute('data-note-page'))])
    const wanted = latest.current.notes.filter((n) => n.quote && !n.done && pages.has(n.page))
    const flat = root && wanted.length ? flatten(root) : undefined
    found.current = flat
      ? wanted.flatMap((n) => {
          const range = findQuote(flat, { quote: n.quote!, before: n.before ?? '' })
          return range ? [{ id: n.id, range }] : []
        })
      : []
    paint(found.current, latest.current.active)
  }, [])

  useEffect(draw, [notes, page, draw])
  useEffect(() => paint(found.current, active), [active])

  // Svar som åpnes, og sider som kommer inn etter navigering.
  useEffect(() => {
    const root = document.getElementById('innhold')
    if (!root) return
    let timer: ReturnType<typeof setTimeout> | undefined
    const observer = new MutationObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(draw, 80)
    })
    observer.observe(root, { childList: true, subtree: true })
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
function useSelection(page: string) {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const current = useRef(page)
  current.current = page

  const range = () => {
    const s = getSelection()
    const root = content()
    if (!s || s.isCollapsed || !s.rangeCount || !root) return undefined
    const r = s.getRangeAt(0)
    const el = r.commonAncestorContainer instanceof Element ? r.commonAncestorContainer : r.commonAncestorContainer.parentElement
    return el && root.contains(el) && !el.closest('textarea, input, nav') ? { r, root, el } : undefined
  }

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
  }, [])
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
  }, [])

  return { at, read, clear }
}
