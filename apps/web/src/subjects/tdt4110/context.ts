// LLM-kontekst for TDT4110: hva hver side gir en chatbot som markdown. Én oppføring per side i
// src/routes/tdt4110/, med samme sti. Se src/shared/context/context.ts og AGENTS.md.
import { defineContext, type ContextTools } from '#/shared/context/context'
import { examFacts, examResources, notInSyllabus } from './data/course'
import { examShape, examTitle, exams, relevanceInfo } from './data/exams'
import { getTask, tasks } from './data/tasks'
import { getTopic, topics, traces } from './data/topics'
import type { Topic, Trace } from './data/types'

type Link = ContextTools['link']
const bullets = (items: string[]) => items.map((i) => `- ${i.replace(/\n+/g, '\n  ')}`).join('\n')
const join = (...parts: string[]) => parts.filter(Boolean).join('\n\n')
const py = (code: string) => '```python\n' + code + '\n```'
const topicLink = (t: Topic, link: Link) => link(`${t.num}. ${t.title}`, `/tema/${t.id}`)

const traceMd = (t: Trace, n: number) => join(`### Kodelesing ${n}`, py(t.code), `**Utskrift (fasit):**\n\n\`\`\`\n${t.out}\n\`\`\``, t.why)

export const context = defineContext({
  title: 'TDT4110 ITGK – eksamensøving',
  about:
    'Eksamensøving i TDT4110 Informasjonsteknologi, grunnkurs (ITGK, NTNU), som er programmering i Python med numpy og matplotlib. Fra Mattepils. Pensum følger pensumlista på Canvas høsten 2026.',
  instructions: [
    'Svar på norsk.',
    'På eksamen kan studenten ikke kjøre koden. Forklar hva koden gjør linje for linje, slik man gjør for hånd.',
    'Ved «Skriv funksjon»-oppgaver: gi hint først, og hele løsningen bare hvis studenten ber om den.',
    'Hold deg til pensum: ikke rekursjon, klasser eller biblioteker utover numpy og matplotlib.',
  ],
  pages: [
    {
      path: '/',
      title: 'Oversikt',
      render: (_, { link }) =>
        join(
          '## Eksamen',
          bullets(examFacts.map((f) => `**${f.title}.** ${f.text}`)),
          '### Hjelpemidler',
          bullets(examResources.map((r) => (r.url ? `[${r.title}](${r.url})` : r.title) + (r.note ? ` (${r.note})` : ''))),
          '### Slik ser et sett ut (høsten 2025, formiddag, 100 p)',
          bullets(examShape.map((s) => `${s.points} p: ${s.title} – ${s.kind}`)),
          '## Temaer',
          bullets(topics.map((t) => `${topicLink(t, link)}: ${t.short}`)),
          '## Øv',
          bullets([
            `${link('Hva skriver koden ut?', '/ov')}: ${traces.length} kodelesingsoppgaver med fasit.`,
            `${link('Skriv funksjon', '/oppgaver')}: ${tasks.length} oppgaver med tester som kjører i nettleseren.`,
            `${link('Tidligere eksamener', '/eksamen')}: alle sett fra 2011 med løsningsforslag.`,
            `${link('Kjør Python', '/kode')}: sandkasse med numpy og matplotlib.`,
          ]),
        ),
    },
    {
      path: '/tema/$id',
      title: 'Tema',
      summary: 'Notater, feller og kodelesing med fasit for hvert tema i pensum.',
      label: ({ id }) => getTopic(id)?.title ?? id,
      list: () => topics.map((t) => ({ id: t.id })),
      render: ({ id }, { link }) => {
        const t = getTopic(id)
        if (!t) return null
        const related = tasks.filter((x) => x.topics.includes(t.id))
        return join(
          `Tema ${t.num} i pensumlista. ${t.short} Dekket i: ${t.refs} (F = forelesning, Ø = øving, ØF = øvingsforelesning).`,
          t.notes,
          '## Feller',
          bullets(t.pitfalls),
          '## Hva skriver koden ut?',
          ...t.traces.map(traceMd),
          related.length ? '## Skriv funksjon\n\n' + bullets(related.map((x) => link(x.title, `/oppgaver/${x.id}`))) : '',
        )
      },
    },
    {
      path: '/ov',
      title: 'Hva skriver koden ut?',
      summary: 'Kodelesing fra alle temaene, én om gangen.',
      render: (_, { link }) =>
        join(
          'Studenten ser koden, skriver utskriften og sjekker mot fasiten. Stopper koden med en feil, er siste linje i fasiten navnet på feilen. Feil og nye kommer først. Oppgavene med fasit står på temasidene:',
          bullets(topics.map((t) => `${topicLink(t, link)} (${t.traces.length})`)),
        ),
    },
    {
      path: '/oppgaver',
      title: 'Skriv funksjon',
      summary: 'Egne oppgaver i samme stil som de siste oppgavene på eksamen.',
      render: (_, { link }) =>
        join(
          'De siste fem oppgavene på eksamen er «lag funksjonen …» (6 p hver), skrevet uten å kunne kjøre koden. Oppgavene her er egne, med tester som kjører i nettleseren.',
          bullets(tasks.map((t) => `${link(t.title, `/oppgaver/${t.id}`)} (${t.topics.map((id) => getTopic(id)?.title).join(', ')})`)),
        ),
    },
    {
      path: '/oppgaver/$id',
      title: 'Oppgave',
      summary: 'Oppgavetekst, testene og løsningsforslag.',
      label: ({ id }) => getTask(id)?.title ?? id,
      list: () => tasks.map((t) => ({ id: t.id })),
      render: ({ id }) => {
        const t = getTask(id)
        if (!t) return null
        return join(
          t.q,
          '## Startkode',
          py(t.start),
          '## Testene',
          'Kjøres etter koden til studenten, hver for seg:',
          py(t.tests.join('\n\n')),
          '## Løsningsforslag (gi hint først)',
          py(t.solution),
          t.tips ?? '',
        )
      },
    },
    {
      path: '/eksamen',
      title: 'Tidligere eksamener',
      summary: 'Alle eksamenene fra 2011 med lenker til oppgaver og løsningsforslag.',
      render: () =>
        join(
          'PDF-ene ligger i emnets åpne repo på git.ntnu.no.',
          '### Ikke pensum lenger',
          bullets(notInSyllabus),
          ...([1, 2, 3] as const).map((rel) =>
            join(
              `## ${relevanceInfo[rel].name}`,
              relevanceInfo[rel].blurb,
              bullets(
                exams
                  .filter((e) => e.relevance === rel)
                  .map(
                    (e) =>
                      `${examTitle(e)}: ` +
                      e.sets
                        .map((s) => [s.label, s.q && `[oppgaver](${s.q})`, s.lf && `[LF](${s.lf})`, s.notebook && `[notebook](${s.notebook})`].filter(Boolean).join(' '))
                        .join('; ') +
                      (e.note ? `. ${e.note}` : ''),
                  ),
              ),
            ),
          ),
        ),
    },
    {
      path: '/kode',
      title: 'Kjør Python',
      summary: 'Sandkasse som kjører Python med numpy og matplotlib i nettleseren.',
      render: () =>
        'En editor som kjører Python 3.12 i nettleseren (Pyodide). numpy og matplotlib lastes ved import, og plott vises under koden. `input()` virker ikke. Studenten kan lime inn kode fra eksamenssettene for å sjekke svarene sine.',
    },
  ],
})
