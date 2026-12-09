// Live chat til venstre på siden: alle som er inne på et fag (ett rom for alle fag). Alle velger et brukernavn
// (usernames.ts); til da heter man et tilfeldig navn som «Søvnig Kapybara». @brukernavn tagger noen, og skjermen deres
// pulserer (pulse.ts).
// Meldinger fra andre fag merkes med fagkode.
// Kan minimeres til en fane nederst til venstre. På brede skjermer flytter den innholdet til siden (chat.css).
// Fagene tar den med i layouten sin og gir den lageret sitt: `chat-id` (hvem du er) og `ui:chat` (åpen eller lukket).
import { useNavigate } from '@tanstack/react-router'
import { Component, Fragment, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react'
import { useHydrated, type Store } from '#/shared/state/store'
import { appSubjects } from '#/subjects'
import { layoutRows } from './layout'
import { BOT_NAME, completeMention, fixMentions, mentionAt } from './pilsbot'
import { GIF_PREFIX, MAX_LENGTH, gifStill, gifUrl, nameFromSeed, nameHue, newSeed, type ChatGif, type ChatMessage, type Person, type ServerEvent } from './rules'
import { GifPicker } from './GifPicker'
import { MAX_NAME, checkUsername, fixTags, splitTags, suggestTags, tagsUser, userMap, type NameError } from './usernames'
import { pulseScreen } from './pulse'
import { onRenameRequest } from './RenameButton'
import { readSharedSeed, writeSharedSeed } from './identity'
import { onShareToChat, type SnapshotPage, type SnapshotTools } from './snapshot'
import { Participants } from './Participants'
import { VoiceChannel, VoiceTab } from './VoiceChannel'
import { useVoice } from './useVoice'
import type { VoiceClientEvent, VoiceError } from './voice'

type Status = 'kobler' | 'tilkoblet' | 'frakoblet'

/** Åpen som standard på skjermer der det er plass ved siden av innholdet. */
const WIDE = '(min-width: 1100px)'

/**
 * Kjøres før React tar over: setter data-chat="open" med en gang når chatten vil være åpen (samme regel som `open`),
 * så innholdet har riktig bredde fra start og nettleseren kan gjenopprette scroll-posisjonen ved refresh.
 */
const openEarly = (prefix: string) =>
  `try{var v=localStorage.getItem(${JSON.stringify(prefix + 'ui:chat')});v=v==null?null:JSON.parse(v);` +
  `if(v==null?matchMedia(${JSON.stringify(WIDE)}).matches:v)document.documentElement.dataset.chat='open'}catch(e){}`

const errors: Record<Extract<ServerEvent, { type: 'error' }>['reason'], string> = {
  limit: 'Rolig nå, vent litt før du sender mer.',
  invalid: 'Meldingen kunne ikke sendes.',
  duplicate: 'Du sendte akkurat det samme.',
  'too-big': 'Notatsiden er for stor til å deles. Prøv med færre bilder.',
  'bot-busy': 'Pilsbot svarer noen andre. Ett spørsmål av gangen.',
  'bot-limit': 'Pilsbot gidder ikke mer av deg nå. Vent et par minutter.',
  'bot-empty': 'Pilsbot har drukket opp dagens kvote. Prøv igjen i morgen.',
  'bot-error': 'Pilsbot fikk hjerneteppe. Prøv igjen senere.',
  'voice-off': 'Talekanalen er stengt.',
  'voice-full': 'Talekanalen er full.',
  'voice-limit': 'For mange forsøk. Vent litt før du prøver igjen.',
  'voice-budget': 'Talekanalen er stengt resten av perioden.',
  'voice-error': 'Talekanalen falt ut.',
  'voice-busy': 'Talekanalen er opptatt. Prøv igjen om litt.',
}

const nameErrors: Record<NameError, string> = {
  'name-invalid': '3–20 tegn: bokstaver, tall og _.',
  'name-reserved': 'Det navnet er reservert.',
  'name-taken': 'Noen har allerede det navnet.',
  'name-wait': 'Du kan bare bytte navn én gang i uken.',
  'name-limit': 'For mange forsøk. Vent litt.',
}

const day = (at: number) => new Date(at).toLocaleDateString('nb-NO', { weekday: 'long', day: 'numeric', month: 'long' })

const time = (at: number) => new Date(at).toLocaleTimeString('nb-NO', { hour: '2-digit', minute: '2-digit' })

/** Hvis visningen ikke kan lastes (f.eks. rett etter en deploy), feiler bare dialogen, ikke hele siden. */
class ViewerBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="lc-empty">
        <p>Kunne ikke vise notatsiden. Siden er trolig oppdatert siden du åpnet den.</p>
        <button type="button" className="lc-send" onClick={() => location.reload()}>
          Last inn på nytt
        </button>
      </div>
    )
  }
}

/** Tagger meldingen deg? Bare brukernavn kan tagges, og ikke av deg selv. */
const isTag = (m: ChatMessage, me: string, username?: string | null) => !!username && !m.snap && !m.gif && m.name !== me && tagsUser(m.text, username)

/** Fanen hopper én gang (ikke hvis brukeren har slått av animasjoner). */
function bounce(el: HTMLElement | null) {
  if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  el.animate(
    [
      { transform: 'translateY(0) scale(1)' },
      { transform: 'translateY(-10px) scale(1.06)', offset: 0.3 },
      { transform: 'translateY(0) scale(1)', offset: 0.55 },
      { transform: 'translateY(-4px) scale(1.02)', offset: 0.75 },
      { transform: 'translateY(0) scale(1)' },
    ],
    { duration: 750, easing: 'ease-out' },
  )
}

/** En delt notatside som er åpnet. `page` er undefined mens den hentes, og null hvis den ikke finnes lenger. */
type Viewing = { id: number; title: string; name: string; page?: SnapshotPage | null }

/**
 * `below`: CSS-selektor til en header som chatten skal ligge rett under. Når headeren scrolles ut av syne, glir chatten
 * opp til toppen, så det aldri blir et tomt felt over den.
 */
export function LiveChat({ store, title = 'Live chat', snapshots, below }: { store: Store; title?: string; snapshots?: SnapshotTools; below?: string }) {
  const hydrated = useHydrated()
  const [seed, setSeed] = store.useStored<string>('chat-id', '')
  const [stored, setOpen] = store.useStored<boolean | null>('ui:chat', null)
  /** Id-en til den nyeste meldingen man har sett med chatten åpen. Det som er nyere og fra andre, er ulest. */
  const [seen, setSeen] = store.useStored<number | null>('ui:chat-sett', null)
  const seenRef = useRef(seen)
  seenRef.current = seen
  const [wide, setWide] = useState(() => typeof window !== 'undefined' && matchMedia(WIDE).matches)
  const open = hydrated && (stored ?? wide)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [online, setOnline] = useState(0)
  const [people, setPeople] = useState<Person[]>([])
  const [status, setStatus] = useState<Status>('kobler')
  const [notice, setNotice] = useState('')
  const [gifs, setGifs] = useState(false)
  const [gifOn, setGifOn] = useState(false)
  const gifButton = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState('')
  /** Navnet i chatten (brukernavnet, eller det tilfeldige til man har valgt ett). Kommer fra serveren. */
  const [named, setNamed] = useState<string | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [nextChange, setNextChange] = useState<number | null>(null)
  const [users, setUsers] = useState<string[]>([])
  /** Dialogen for å bytte brukernavn, åpnet fra «Bytt brukernavn» i bunnteksten (RenameButton). */
  const [naming, setNaming] = useState(false)
  const [nameError, setNameError] = useState('')
  const ws = useRef<WebSocket | null>(null)
  const usernameRef = useRef(username)
  usernameRef.current = username
  const meRef = useRef('')
  /** Meldinger med høyere id enn dette kan pulsere skjermen. Starter på det man har sett. */
  const pulsedUpTo = useRef<number | null>(null)
  const sendVoice = useCallback((event: VoiceClientEvent) => {
    const socket = ws.current
    if (socket?.readyState !== WebSocket.OPEN) return false
    try {
      socket.send(JSON.stringify(event))
      return true
    } catch {
      return false
    }
  }, [])
  const voice = useVoice(sendVoice)
  const { receive, receiveError, disconnect } = voice
  const openRef = useRef(open)
  openRef.current = open
  const tab = useRef<HTMLButtonElement>(null)
  const minimize = useRef<HTMLButtonElement>(null)
  const moveFocus = useRef(false)
  const log = useRef<HTMLOListElement>(null)
  const panel = useRef<HTMLElement>(null)
  const stick = useRef(true)
  const [viewing, setViewing] = useState<Viewing | null>(null)
  const pages = useRef(new Map<number, SnapshotPage | null>())
  const viewingRef = useRef(viewing)
  viewingRef.current = viewing

  // Hvem du er: en tilfeldig id som huskes. Navnet regnes ut fra den på serveren. Id-en deles mellom fagene
  // gjennom en cookie (identity.ts), så man heter det samme overalt.
  useEffect(() => {
    if (!hydrated) return
    const shared = readSharedSeed()
    if (shared && shared !== seed) return setSeed(shared)
    const mine = seed || newSeed()
    if (!seed) setSeed(mine)
    // Skrives hver gang, så cookien ikke går ut så lenge man er innom.
    writeSharedSeed(mine)
  }, [hydrated, seed, setSeed])

  useEffect(() => {
    const mq = matchMedia(WIDE)
    const on = () => setWide(mq.matches)
    on()
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  // Innholdet flytter seg til siden når chatten er åpen på brede skjermer.
  // Venter til siden er hydrert: før det har skriptet fra openEarly satt det riktige.
  useEffect(() => {
    if (!hydrated) return
    const root = document.documentElement
    if (open) root.dataset.chat = 'open'
    else delete root.dataset.chat
    return () => {
      delete root.dataset.chat
    }
  }, [open, hydrated])

  // Tilkoblingen, med ny tilkobling og økende ventetid hvis den faller ut.
  useEffect(() => {
    if (!seed) return
    let closed = false
    let retry = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let ping: ReturnType<typeof setInterval> | undefined

    const connect = () => {
      setStatus('kobler')
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'
      // På fagets subdomene er stien /chat. Uten subdomene (workers.dev) ligger faget under /<fag>.
      const sub = location.hostname.split('.')[0]
      const first = location.pathname.split('/')[1]
      const prefix = !appSubjects.includes(sub) && appSubjects.includes(first) ? `/${first}` : ''
      const socket = new WebSocket(`${proto}://${location.host}${prefix}/chat?id=${seed}`)
      ws.current = socket
      socket.onopen = () => {
        if (closed || ws.current !== socket) return
        retry = 0
        setStatus('tilkoblet')
        ping = setInterval(() => socket.readyState === WebSocket.OPEN && socket.send('ping'), 30_000)
      }
      socket.onmessage = (e) => {
        if (closed || ws.current !== socket || e.data === 'pong') return
        let ev: ServerEvent
        try {
          ev = JSON.parse(e.data)
        } catch {
          return
        }
        if (ev.type === 'hello' || ev.type === 'me') {
          setNamed(ev.name)
          meRef.current = ev.name
          setUsername(ev.username ?? null)
          usernameRef.current = ev.username ?? null
          setNextChange(ev.nextChange ?? null)
        }
        if (ev.type === 'hello') {
          setMessages(ev.messages)
          setOnline(ev.online)
          setPeople(ev.people ?? [])
          setUsers(ev.users ?? [])
          setGifOn(!!ev.gif)
          // Tagget mens man var borte: pulser én gang.
          if (pulsedUpTo.current === null) pulsedUpTo.current = seenRef.current
          const after = pulsedUpTo.current
          const tagged = after === null ? [] : ev.messages.filter((m) => m.id > after && isTag(m, ev.name, ev.username))
          if (ev.messages.length) pulsedUpTo.current = Math.max(after ?? 0, ev.messages.at(-1)!.id)
          if (tagged.length) pulseScreen()
        } else if (ev.type === 'me') {
          setNaming(false)
          setNameError('')
        } else if (ev.type === 'users') {
          setUsers(ev.users)
        } else if (ev.type === 'name-error') {
          setNameError(ev.reason === 'name-wait' && ev.until ? `Du kan bytte navn igjen ${day(ev.until)}.` : nameErrors[ev.reason])
        } else if (ev.type === 'msg') {
          setMessages((m) => [...m.slice(-199), ev.message])
          pulsedUpTo.current = Math.max(pulsedUpTo.current ?? 0, ev.message.id)
          // Ny melding fra noen andre mens chatten er lukket: fanen hopper én gang.
          if (!openRef.current && ev.message.name !== meRef.current) bounce(tab.current)
          if (isTag(ev.message, meRef.current, usernameRef.current)) {
            pulseScreen()
            setNotice(`${ev.message.name} tagget deg`)
          }
        } else if (ev.type === 'online') {
          setOnline(ev.online)
          setPeople(ev.people ?? [])
        }
        else if (ev.type === 'snapshot') {
          pages.current.set(ev.id, ev.page)
          if (viewingRef.current?.id === ev.id) setViewing({ ...viewingRef.current, page: ev.page })
        } else if (ev.type === 'error') {
          if (ev.reason.startsWith('voice-')) receiveError(ev.reason as VoiceError, errors[ev.reason])
          else setNotice(errors[ev.reason])
        } else void receive(ev)
      }
      socket.onclose = () => {
        clearInterval(ping)
        if (closed) return
        disconnect()
        setStatus('frakoblet')
        timer = setTimeout(connect, Math.min(30_000, 1000 * 2 ** retry++))
      }
    }
    connect()
    return () => {
      closed = true
      clearTimeout(timer)
      clearInterval(ping)
      disconnect()
      ws.current?.close()
    }
  }, [seed, receive, receiveError, disconnect])

  // Lest: alt som er i lista mens chatten er åpen. Første besøk: historikken regnes som lest.
  const latest = messages.at(-1)?.id
  useEffect(() => {
    if (latest !== undefined && (open || seen === null) && latest !== seen) setSeen(latest)
  }, [open, latest, seen, setSeen])

  // Toppen følger bunnen av headeren (`below`) mens den er synlig.
  useEffect(() => {
    if (!open || !below) return
    const header = document.querySelector(below)
    if (!header) return
    let frame = 0
    const place = () => {
      frame = 0
      const top = Math.max(0, header.getBoundingClientRect().bottom)
      panel.current?.style.setProperty('--lc-top', `${top}px`)
      // Helt øverst (headeren er borte): faget kan gi chatten en strek på toppen.
      panel.current?.toggleAttribute('data-top', top === 0)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(place)
    }
    place()
    addEventListener('scroll', schedule, { passive: true })
    addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener('scroll', schedule)
      removeEventListener('resize', schedule)
    }
  }, [open, below])

  // «Del i chatten» på en notatside.
  useEffect(
    () =>
      onShareToChat((page) => {
        setOpen(true)
        if (ws.current?.readyState !== WebSocket.OPEN) return setNotice('Chatten er ikke tilkoblet. Prøv igjen om litt.')
        ws.current.send(JSON.stringify({ type: 'snapshot', page }))
        stick.current = true
      }),
    [setOpen],
  )

  const view = (m: ChatMessage) => {
    if (!m.snap) return
    const { id, title } = m.snap
    const cached = pages.current.get(id)
    setViewing({ id, title, name: m.name, page: cached })
    if (cached === undefined) ws.current?.send(JSON.stringify({ type: 'get-snapshot', id }))
  }

  // Hold lista nederst, med mindre brukeren har scrollet opp for å lese.
  useEffect(() => {
    const el = log.current
    if (el && stick.current) el.scrollTop = el.scrollHeight
  }, [messages, open, notice])

  useEffect(() => {
    const el = log.current
    if (!open || !el) return
    const observer = new ResizeObserver(() => {
      if (stick.current) el.scrollTop = el.scrollHeight
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [open])

  useEffect(() => {
    if (!moveFocus.current) return
    moveFocus.current = false
    const button = open ? minimize.current : tab.current
    button?.focus()
  }, [open])

  useEffect(
    () =>
      onRenameRequest(() => {
        setNameError('')
        setNaming(true)
      }),
    [],
  )

  useEffect(() => {
    if (!notice) return
    const t = setTimeout(() => setNotice(''), 4000)
    return () => clearTimeout(t)
  }, [notice])

  const me = named ?? (seed ? nameFromSeed(seed) : '')
  const known = useMemo(() => userMap(users), [users])
  const onlineNames = useMemo(() => new Set(people.map((p) => p.name.toLowerCase())), [people])
  const tagOptions = useMemo(() => users.filter((u) => u !== username), [users, username])
  const unread = open || seen === null ? 0 : messages.filter((m) => m.id > seen && m.name !== me).length
  const connection = status === 'tilkoblet' ? `${online} på nett` : status === 'kobler' ? 'Kobler til …' : 'Frakoblet'

  const toggleChat = () => {
    moveFocus.current = true
    setOpen(!open)
  }

  const send = () => {
    const text = fixTags(fixMentions(draft.trim()), tagOptions)
    if (!text || ws.current?.readyState !== WebSocket.OPEN) return
    ws.current.send(JSON.stringify({ type: 'send', text }))
    setDraft('')
    stick.current = true
  }

  const sendGif = (gif: ChatGif, title: string) => {
    if (ws.current?.readyState !== WebSocket.OPEN) return setNotice('Chatten er ikke tilkoblet. Prøv igjen om litt.')
    ws.current.send(JSON.stringify({ type: 'gif', gif, title }))
    setGifs(false)
    stick.current = true
    document.getElementById('lc-input')?.focus()
  }

  if (!hydrated) return <script dangerouslySetInnerHTML={{ __html: openEarly(store.prefix) }} />

  // Alle må ha brukernavn: uten ett dekker en dialog hele siden, enten chatten er åpen eller ikke.
  const mustName = status === 'tilkoblet' && named !== null && !username
  const renaming = naming && !!username
  const saveName = (name: string) => {
    const checked = checkUsername(name)
    if (!checked.ok) return setNameError(nameErrors[checked.reason])
    if (checked.name.toLowerCase() !== username?.toLowerCase() && known.has(checked.name.toLowerCase())) return setNameError(nameErrors['name-taken'])
    if (ws.current?.readyState !== WebSocket.OPEN) return setNameError('Chatten er ikke tilkoblet.')
    setNameError('')
    ws.current.send(JSON.stringify({ type: 'set-name', name: checked.name }))
  }

  const unreadLabel = unread === 1 ? ', 1 ny melding' : unread > 1 ? `, ${unread} nye meldinger` : ''
  const nameDialog = mustName ? (
    <NameDialog error={nameError} onSave={saveName} />
  ) : renaming ? (
    <NameDialog
      current={username}
      nextChange={nextChange}
      error={nameError}
      onSave={saveName}
      onCancel={() => {
        setNaming(false)
        setNameError('')
      }}
    />
  ) : null
  if (!open)
    return (
      <>
      {nameDialog}
      <div className="lc-tab lc-v-dock">
        <button type="button" ref={tab} className={`lc-tab ${unread ? 'lc-unread' : ''}`} onClick={toggleChat} aria-label={`Åpne ${title.toLowerCase()}, ${connection}${unreadLabel}`}>
          <span className={`lc-dot ${status}`} aria-hidden="true" />
          {title}
          {online > 0 && <span className="lc-online">{online} på nett</span>}
          {unread > 0 && <span className="lc-badge">{unread > 99 ? '99+' : unread}</span>}
        </button>
        <VoiceTab voice={voice} onLeave={() => tab.current?.focus()} />
      </div>
      </>
    )

  return (
    <aside className="lc" aria-label={title} ref={panel}>
      <div className="lc-head">
        <span className={`lc-dot ${status}`} aria-hidden="true" />
        <h2 className="lc-title">{title}</h2>
        <span className="lc-online">{connection}</span>
        <button type="button" ref={minimize} className="lc-min" onClick={toggleChat} aria-label="Minimer chatten" title="Minimer">
          _
        </button>
      </div>
      <VoiceChannel voice={voice} subject={store.code} />
      {status === 'tilkoblet' && <Participants people={people} me={me} subject={store.code} />}
      <ol
        className="lc-log"
        ref={log}
        role="log"
        aria-label="Meldinger"
        onScroll={(e) => {
          const el = e.currentTarget
          stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
        }}
      >
        {!messages.length && <li className="lc-empty">{status === 'tilkoblet' ? 'Ingen meldinger ennå. Si hei!' : connection}</li>}
        {layoutRows(messages).map(({ message: m, head, day }) => (
          <Fragment key={m.id}>
            {day && (
              <li className="lc-day" role="separator">
                <span>{day}</span>
              </li>
            )}
            <li
              className={`lc-msg ${head ? 'lc-first' : 'lc-cont'}${m.name === me ? ' lc-me' : ''}${m.name === BOT_NAME ? ' lc-bot' : ''}${isTag(m, me, username) ? ' lc-tagged' : ''}`}
              title={head ? undefined : time(m.at)}
            >
              {head ? (
                <span className="lc-meta">
                  <b className="lc-name" title={m.name} style={{ '--lc-hue': nameHue(m.name) } as CSSProperties}>
                    {m.name}
                  </b>
                  {m.name === me && <span className="lc-you">(deg)</span>}
                  <time className="lc-time" dateTime={new Date(m.at).toISOString()}>
                    {time(m.at)}
                  </time>
                  {m.from && m.from !== store.code && (
                    <span className="lc-from" title={`Sendt fra ${m.from.toUpperCase()}`}>
                      {m.from.toUpperCase()}
                    </span>
                  )}
                </span>
              ) : (
                <span className="sr-only">
                  {m.name}, {time(m.at)}:
                </span>
              )}
              {m.gif ? (
                <picture className="lc-gif">
                  <source media="(prefers-reduced-motion: reduce)" srcSet={gifStill(m.gif.id)} />
                  <img src={gifUrl(m.gif.id)} width={m.gif.w} height={m.gif.h} alt={m.text.slice(GIF_PREFIX.length).trim() || 'GIF'} loading="lazy" decoding="async" />
                </picture>
              ) : m.snap ? (
                <button type="button" className="lc-snap" onClick={() => view(m)}>
                  <span className="lc-snap-icon" aria-hidden="true">
                    📄
                  </span>
                  <span className="lc-snap-title">{m.snap.title}</span>
                  <span className="lc-snap-open">Åpne</span>
                </button>
              ) : (
                <span className="lc-text">
                  <Mentions text={m.text} users={known} me={username} />
                </span>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
      {nameDialog}
      <form
        className="lc-form"
        onSubmit={(e) => {
          e.preventDefault()
          send()
        }}
      >
        <p className="lc-who" id="lc-who">
          Du er <b style={{ '--lc-hue': nameHue(me) } as CSSProperties}>{username ? `@${me}` : me}</b>
          <span className="lc-hint"> · spør @pilsbot</span>
        </p>
        <div className="lc-row">
          <MentionInput
            id="lc-input"
            aria-label="Melding"
            aria-describedby="lc-who"
            users={tagOptions}
            known={known}
            online={onlineNames}
            me={username}
            value={draft}
            maxLength={MAX_LENGTH}
            placeholder={status === 'tilkoblet' ? 'Skriv en melding …' : 'Venter på tilkobling …'}
            onChange={setDraft}
          />
          {gifOn && (
            <button
              ref={gifButton}
              type="button"
              className="lc-gif-btn"
              aria-expanded={gifs}
              aria-label="Send en GIF"
              title="Send en GIF"
              disabled={status !== 'tilkoblet'}
              onClick={() => setGifs((g) => !g)}
            >
              GIF
            </button>
          )}
          <button type="submit" className="lc-send" disabled={!draft.trim() || status !== 'tilkoblet'}>
            Send
          </button>
        </div>
        {gifs && (
          <GifPicker
            onPick={sendGif}
            onClose={(refocus) => {
              setGifs(false)
              if (refocus) gifButton.current?.focus()
            }}
          />
        )}
        <p className="lc-notice" role="status">
          {notice}
        </p>
      </form>
      {viewing && <SnapshotDialog viewing={viewing} tools={snapshots} onClose={() => setViewing(null)} />}
    </aside>
  )
}

/** Teksten med taggene fremhevet: @pilsbot i gull med en bølge, brukernavn i sin farge, og deg selv markert. */
function Mentions({ text, users, me }: { text: string; users: ReadonlyMap<string, string>; me: string | null }) {
  return splitTags(text, users).map((p, i) =>
    p.tag === 'bot' ? (
      <Wave key={i} text={p.text} />
    ) : p.tag === 'user' ? (
      <span key={i} className={`lc-tag${p.name === me ? ' lc-tag-me' : ''}`} style={{ '--lc-hue': nameHue(p.name!) } as CSSProperties}>
        {p.text}
      </span>
    ) : (
      p.text
    ),
  )
}

function Wave({ text }: { text: string }) {
  return (
    <span className="lc-mention">
      {[...text].map((c, i) => (
        <span key={i} style={{ '--i': i } as CSSProperties}>
          {c}
        </span>
      ))}
    </span>
  )
}

const MIRRORED = ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'paddingLeft', 'paddingRight', 'paddingTop', 'paddingBottom', 'borderLeftWidth', 'borderRightWidth', 'borderTopWidth', 'borderBottomWidth'] as const

type MentionProps = {
  value: string
  onChange: (v: string) => void
  /** Brukernavn man kan tagge (uten ditt eget). */
  users: string[]
  /** Alle brukernavn, med små bokstaver som nøkkel. */
  known: ReadonlyMap<string, string>
  /** Små bokstaver: de som er på nett, og kommer først i forslagene. */
  online: ReadonlySet<string>
  me: string | null
}

/**
 * Et vanlig tekstfelt med to ekstra ting for tagging:
 * - Skrivehjelp: står markøren i et @-ord, vises forslag over feltet (Pilsbot og brukernavn, også ved skrivefeil).
 *   Piltastene velger, og Tab eller Enter fyller inn.
 * - Når teksten har tagger, tegnes den på nytt i et lag bak feltet med taggene fremhevet. Feltets egen tekst blir da
 *   gjennomsiktig. Laget kopierer fonten og avstandene fra feltet, så teksten ligger likt, og følger med når feltet scroller.
 */
function MentionInput({ value, onChange, users, known, online, me, ...rest }: MentionProps & Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'className'>) {
  const input = useRef<HTMLInputElement>(null)
  const mirror = useRef<HTMLDivElement>(null)
  const active = splitTags(value, known).some((p) => p.tag)
  const [caret, setCaret] = useState<number | null>(null)
  const [dismissed, setDismissed] = useState<number | null>(null)
  const [selected, setSelected] = useState(0)
  const at = caret === null ? null : mentionAt(value, caret)
  const options = at && dismissed !== at.start ? suggestTags(at.word, users, online) : []
  const suggest = options.length ? at : null
  const pick = Math.min(selected, options.length - 1)

  useEffect(() => setSelected(0), [at?.start, at?.word])

  useEffect(() => {
    const i = input.current
    const m = mirror.current
    if (!active || !i || !m) return
    const css = getComputedStyle(i)
    for (const k of MIRRORED) m.style[k] = css[k]
    const sync = () => (m.scrollLeft = i.scrollLeft)
    sync()
    const events = ['scroll', 'keyup', 'click', 'select', 'input'] as const
    for (const e of events) i.addEventListener(e, sync)
    return () => {
      for (const e of events) i.removeEventListener(e, sync)
    }
  }, [active, value])

  const readCaret = () => setCaret(input.current && document.activeElement === input.current ? input.current.selectionStart : null)

  const complete = (index = pick) => {
    const option = options[index]
    if (!suggest || !option) return
    const next = completeMention(value, suggest, option.name)
    onChange(next.text)
    setCaret(next.caret)
    requestAnimationFrame(() => {
      input.current?.focus()
      input.current?.setSelectionRange(next.caret, next.caret)
    })
  }

  return (
    <span className="lc-field">
      {suggest && (
        <ul className="lc-suggest" id="lc-suggest" role="listbox" aria-label="Forslag">
          {options.map((o, i) => (
            <li key={o.name} id={`lc-suggest-${i}`} role="option" aria-selected={i === pick}>
              <button
                type="button"
                tabIndex={-1}
                className={`lc-suggest-item${o.bot ? ' lc-suggest-bot' : ''}${i === pick ? ' lc-picked' : ''}`}
                // Ikke ta fokuset fra feltet.
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setSelected(i)}
                onClick={() => complete(i)}
              >
                {o.bot ? (
                  <>
                    <span aria-hidden="true">🍺</span> <Wave text="@pilsbot" />
                  </>
                ) : (
                  <>
                    <span className="lc-tag" style={{ '--lc-hue': nameHue(o.name) } as CSSProperties}>
                      @{o.name}
                    </span>
                    {online.has(o.name.toLowerCase()) && <span className="lc-p-dot" title="På nett" />}
                  </>
                )}
                {i === pick && <span className="lc-suggest-key">Tab</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {active && (
        <div ref={mirror} className="lc-mirror" aria-hidden="true">
          <Mentions text={value} users={known} me={me} />
        </div>
      )}
      <input
        ref={input}
        className={`lc-input${active ? ' lc-input-tag' : ''}`}
        value={value}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-controls={suggest ? 'lc-suggest' : undefined}
        aria-expanded={!!suggest}
        aria-activedescendant={suggest ? `lc-suggest-${pick}` : undefined}
        onChange={(e) => {
          onChange(e.target.value)
          setCaret(e.target.selectionStart)
          setDismissed(null)
        }}
        onSelect={readCaret}
        onFocus={readCaret}
        onBlur={() => setCaret(null)}
        onKeyDown={(e) => {
          if (!suggest) return
          if (e.key === 'Tab' || e.key === 'Enter') {
            e.preventDefault()
            complete()
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            const step = e.key === 'ArrowDown' ? 1 : -1
            setSelected((pick + step + options.length) % options.length)
          } else if (e.key === 'Escape') {
            e.stopPropagation()
            setDismissed(suggest.start)
          }
        }}
        {...rest}
      />
    </span>
  )
}

/** Velg eller bytt brukernavn. Vises i stedet for skrivefeltet. */
/**
 * Dialogen for brukernavn. Uten `onCancel` må man velge et: den dekker hele siden, Escape gjør ingenting, og lukker
 * nettleseren den likevel, åpnes den igjen. Med `onCancel` (bytte navn) kan den lukkes som vanlig.
 */
function NameDialog({ current = null, nextChange = null, error, onSave, onCancel }: { current?: string | null; nextChange?: number | null; error: string; onSave: (name: string) => void; onCancel?: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const cancel = useRef(onCancel)
  cancel.current = onCancel
  useEffect(() => {
    const d = ref.current
    if (!d) return
    const closed = () => {
      if (cancel.current) cancel.current()
      else if (!d.open && d.isConnected) d.showModal()
    }
    if (!d.open) d.showModal()
    d.addEventListener('close', closed)
    return () => d.removeEventListener('close', closed)
  }, [])
  return (
    <dialog
      ref={ref}
      className="lc-dialog lc-name-dialog"
      aria-labelledby="lc-name-title"
      onCancel={(e) => !onCancel && e.preventDefault()}
      onClick={(e) => onCancel && e.target === ref.current && ref.current?.close()}
    >
      <NameForm current={current} nextChange={nextChange} error={error} onSave={onSave} onCancel={onCancel && (() => ref.current?.close())} />
    </dialog>
  )
}

function NameForm({ current, nextChange, error, onSave, onCancel }: { current: string | null; nextChange: number | null; error: string; onSave: (name: string) => void; onCancel?: () => void }) {
  const [value, setValue] = useState(current ?? '')
  const field = useRef<HTMLInputElement>(null)
  const locked = !!current && nextChange !== null && nextChange > Date.now()
  useEffect(() => field.current?.focus(), [])
  return (
    <form
      className="lc-form lc-name-form"
      aria-labelledby="lc-name-title"
      onSubmit={(e) => {
        e.preventDefault()
        if (!locked) onSave(value)
      }}
    >
      <p className="lc-name-title" id="lc-name-title">
        {current ? 'Bytt brukernavn' : 'Velg et brukernavn'}
      </p>
      <p className="lc-who" id="lc-name-help">
        {locked
          ? `Du kan bytte igjen ${day(nextChange!)}.`
          : current
            ? 'Andre kan tagge deg med @navn. Du kan bytte det én gang i uken.'
            : 'Alle på mattepils har et brukernavn. Det vises i chatten, og andre kan tagge deg med @navn. Du kan bytte det én gang i uken.'}
      </p>
      <div className="lc-row">
        <span className="lc-at-field">
          <span aria-hidden="true">@</span>
          <input
            ref={field}
            className="lc-input"
            aria-label="Brukernavn"
            aria-describedby="lc-name-help"
            value={value}
            maxLength={MAX_NAME + 1}
            autoComplete="off"
            spellCheck={false}
            disabled={locked}
            placeholder="brukernavn"
            onChange={(e) => setValue(e.target.value.replace(/\s/g, ''))}
            onKeyDown={(e) => e.key === 'Escape' && onCancel?.()}
          />
        </span>
        <button type="submit" className="lc-send" disabled={locked || !value.trim() || value === current}>
          Lagre
        </button>
      </div>
      <p className="lc-notice" role="status">
        {error}
      </p>
      {onCancel && (
        <button type="button" className="lc-rename lc-later" onClick={onCancel}>
          Avbryt
        </button>
      )}
    </form>
  )
}

/** Den delte notatsiden, skrivebeskyttet, med mulighet til å kopiere den inn i egne notater. */
function SnapshotDialog({ viewing, tools, onClose }: { viewing: Viewing; tools?: SnapshotTools; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const navigate = useNavigate()
  const [copying, setCopying] = useState(false)
  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
  }, [])
  const { page } = viewing
  return (
    <dialog ref={ref} className="lc-dialog" aria-labelledby="lc-dialog-title" onClose={onClose} onClick={(e) => e.target === ref.current && ref.current?.close()}>
      <div className="lc-dialog-head">
        <h2 id="lc-dialog-title" className="lc-dialog-title">
          {page?.title ?? viewing.title}
        </h2>
        <span className="lc-dialog-by">delt av {viewing.name}</span>
        <button type="button" className="lc-min" onClick={() => ref.current?.close()} aria-label="Lukk">
          ×
        </button>
      </div>
      <div className="lc-dialog-body">
        {page === undefined ? (
          <p className="lc-empty">Henter notatsiden …</p>
        ) : page === null ? (
          <p className="lc-empty">Notatsiden er ikke lagret lenger. Chatten husker bare de siste delte sidene.</p>
        ) : tools ? (
          <ViewerBoundary>
            <Suspense fallback={<p className="lc-empty">Laster …</p>}>
              <tools.Viewer page={page} />
            </Suspense>
          </ViewerBoundary>
        ) : (
          <p className="lc-empty">Dette faget kan ikke vise notatsider.</p>
        )}
      </div>
      {page && tools && (
        <div className="lc-dialog-foot">
          <button
            type="button"
            className="lc-send"
            disabled={copying}
            onClick={async () => {
              setCopying(true)
              try {
                const to = await tools.copy(page)
                ref.current?.close()
                void navigate({ to: to as never })
              } catch {
                setCopying(false)
              }
            }}
          >
            {copying ? 'Kopierer …' : 'Kopier til mine notater'}
          </button>
        </div>
      )}
    </dialog>
  )
}
