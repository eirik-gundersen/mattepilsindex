import { Link, createFileRoute } from '@tanstack/react-router'
import { useMemo, useState } from 'react'
import { blocksText, UNTITLED, type Block } from '#/shared/notebook/pages'
import { ShowNotesTab } from '#/shared/sidenotes/Tab'
import { sideNotes } from '#/subjects/tdt4160/lib/notes'
import { notebook } from '#/subjects/tdt4160/lib/pages'

export const Route = createFileRoute('/tdt4160/notater/')({
  component: AllPages,
})

function AllPages() {
  const { pages } = notebook.usePages()
  const [query, setQuery] = useState('')
  const results = useMemo(() => pages.map((page) => ({ page, text: blocksText(page.blocks as Block[]) })), [pages])
  const words = query.toLocaleLowerCase('nb').split(/\s+/).filter(Boolean)
  const shown = results.filter(({ page, text }) => words.every((word) => `${page.title}\n${text}`.toLocaleLowerCase('nb').includes(word)))

  return (
    <section className="sunken nt-overview">
      <h2>Alle notater</h2>
      {pages.length > 3 && (
        <input type="search" aria-label="Søk i sidene" placeholder="Søk i sidene" value={query} onChange={(e) => setQuery(e.target.value)} />
      )}
      {shown.length ? (
        <ul className="nt-previews">
          {shown.map(({ page, text }) => (
            <li key={page.id}>
              <Link to="/tdt4160/notater/$id" params={{ id: page.id }}>{page.title || UNTITLED}</Link>
              {text && <p>{text.split('\n').slice(0, 3).join(' · ')}</p>}
            </li>
          ))}
        </ul>
      ) : (
        <p>{words.length ? 'Ingen sider passer.' : 'Lag en side for tekst, bilder og formler.'}</p>
      )}
      <ShowNotesTab api={sideNotes} as="page" />
    </section>
  )
}
