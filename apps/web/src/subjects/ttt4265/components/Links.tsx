// Lenker mellom temaer, kapitler og videoer, som brikker med ikon i stedet for overskrifter.
import { Link } from '@tanstack/react-router'
import { Tex } from '#/shared/components/Tex'
import type { Chapter, Topic } from '../data/types'
import type { Video } from '../data/videos'
import { Icon } from './Icon'

export function Links({ topics = [], chapters = [], videos = [] }: { topics?: Topic[]; chapters?: Chapter[]; videos?: Video[] }) {
  if (!topics.length && !chapters.length && !videos.length) return null
  return (
    <nav aria-label="Hører sammen med">
      <ul className="linkchips">
        {topics.map((t) => (
          <li key={t.id}>
            <Link to="/ttt4265/tema/$id" params={{ id: t.id }} className={`linkchip a-${t.area}`}>
              <span className="num num-sm">{t.id}</span>
              <Tex>{t.title}</Tex>
            </Link>
          </li>
        ))}
        {chapters.map((c) => (
          <li key={c.id}>
            <Link to="/ttt4265/pensum/$id" params={{ id: c.id }} className="linkchip">
              <Icon name="book" />
              <Tex>{c.title}</Tex>
            </Link>
          </li>
        ))}
        {videos.map((v) => (
          <li key={v.id}>
            <Link to="/ttt4265/video/$id" params={{ id: v.id }} className="linkchip">
              <Icon name="video" />
              {v.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
