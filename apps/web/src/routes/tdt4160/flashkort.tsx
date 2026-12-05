// Flashkort er flyttet inn i Øv som egen modus. Gamle lenker til /flashkort sendes dit med samme utvalg.
import { createFileRoute, redirect } from '@tanstack/react-router'
import { isDeck } from '#/subjects/tdt4160/components/Flashcards'
import { topicIds } from '#/subjects/tdt4160/data/topics'
import type { TopicId } from '#/subjects/tdt4160/data/types'

const isTopic = (v: unknown): v is TopicId => typeof v === 'string' && (topicIds as string[]).includes(v)

export const Route = createFileRoute('/tdt4160/flashkort')({
  beforeLoad: ({ search }) => {
    const s = search as Record<string, unknown>
    throw redirect({
      to: '/tdt4160/ov',
      search: { modus: 'flashkort', ...(isDeck(s.bunke) && { bunke: s.bunke }), ...(isTopic(s.tema) && { tema: s.tema }) },
      statusCode: 301,
    })
  },
})
