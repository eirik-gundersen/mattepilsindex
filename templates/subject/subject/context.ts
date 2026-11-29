// LLM-kontekst for __CODE_UPPER__: hva hver side gir en chatbot som markdown. Én oppføring per side i
// src/routes/__CODE__/, med samme sti. Se src/shared/context/context.ts og AGENTS.md.
import { defineContext } from '#/shared/context/context'
import { getTopic, topics } from './data/topics'

export const context = defineContext({
  title: '__CODE_UPPER__ __NAME__ – eksamensøving',
  about: 'Eksamensøving i __CODE_UPPER__ __NAME__ (NTNU) fra Mattepils.',
  instructions: ['Svar på norsk.', 'Vis utregningen steg for steg, og bruk metodene her når de passer.'],
  pages: [
    {
      path: '/',
      title: 'Temaer',
      render: (_, { link }) => topics.map((t) => `- ${link(t.title, `/tema/${t.id}`)}`).join('\n'),
    },
    {
      path: '/tema/$id',
      title: 'Tema',
      summary: 'Metode for hvert tema.',
      label: ({ id }) => getTopic(id)?.title ?? id,
      list: () => topics.map((t) => ({ id: t.id })),
      render: ({ id }) => {
        const t = getTopic(id)
        return t ? t.method : null
      },
    },
  ],
})
