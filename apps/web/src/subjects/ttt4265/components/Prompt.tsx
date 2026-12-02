// Oppgaven slik den stilles på eksamen, med figur. Det eneste man ser mens man forbereder seg.
import type { Topic } from '../data/types'
import { TopicFigure } from './figures'
import { Md } from '#/shared/components/Md'

export function Prompt({ topic }: { topic: Topic }) {
  return (
    <section className={`box prompt a-${topic.area}`} data-note-page={`/tema/${topic.id}`}>
      <h2 className="sr-only">Oppgave</h2>
      <Md>{topic.prompt}</Md>
      <TopicFigure id={topic.id} label={topic.figureText} />
    </section>
  )
}
