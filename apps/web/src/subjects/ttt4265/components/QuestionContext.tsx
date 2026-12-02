// Det et spørsmål bygger på: figuren, og hva symbolene betyr.
import { getTopic } from '../data/topics'
import type { Topic } from '../data/types'
import { QuestionFigure, hasOwnQuestionFigure } from './figures'
import { Md } from '#/shared/components/Md'

export function QuestionContext({ topic, figure = true }: { topic: Topic; figure?: boolean }) {
  // Figuren til tema 16 er kretsen fra tema 18, så skjermlesere får teksten derfra.
  const label = hasOwnQuestionFigure(topic.id) ? (getTopic('18') ?? topic).figureText : topic.figureText
  return (
    <div className="q-context">
      {figure && <QuestionFigure id={topic.id} label={label} />}
      <Md className="q-given">{topic.given}</Md>
    </div>
  )
}
