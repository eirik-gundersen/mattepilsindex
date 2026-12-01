// Figurene til samtaletemaene, tegnet på nytt som SVG. <TopicFigure id="5" /> viser figuren til tema 5.
import type { ComponentType } from 'react'

import { Figure1, Figure2, Figure3, Figure4, Figure5, Figure6, Figure7, Figure8, Figure9, Figure11, Figure12, Figure13, Figure14 } from './passive'
import { Figure10 } from './step'
import { Figure15, Figure20 } from './logic'
import { Figure16, Figure17, Figure18, Figure19, Figure21 } from './active'

export const figures: Record<string, ComponentType> = {
  '1': Figure1,
  '2': Figure2,
  '3': Figure3,
  '4': Figure4,
  '5': Figure5,
  '6': Figure6,
  '7': Figure7,
  '8': Figure8,
  '9': Figure9,
  '10': Figure10,
  '11': Figure11,
  '12': Figure12,
  '13': Figure13,
  '14': Figure14,
  '15': Figure15,
  '16': Figure16,
  '17': Figure17,
  '18': Figure18,
  '19': Figure19,
  '20': Figure20,
  '21': Figure21,
}

/** Spørsmålene til tema 16 handler om kretsen inni opampen. Figuren på temaarket er bare symbolet. */
const questionFigures: Record<string, string> = { '16': '18' }
export const hasOwnQuestionFigure = (id: string) => id in questionFigures

/** Figuren spørsmålene til et tema bygger på. */
export function QuestionFigure({ id, label }: { id: string; label: string }) {
  return <TopicFigure id={questionFigures[id] ?? id} label={label} />
}

export function TopicFigure({ id, label }: { id: string; label: string }) {
  const F = figures[id]
  return F ? (
    <figure className="fig" role="img" aria-label={label}>
      <F />
    </figure>
  ) : null
}
