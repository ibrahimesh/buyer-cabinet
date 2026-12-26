import type { CSSProperties } from 'react'
import { STAGES } from '../domain/workflow'

interface Props {
  stage: number
  progress: number
  /** Подпись под текущим этапом, например «9 из 10». */
  note: string
}

/** Шкала этапов в виде трубопровода: пройденные секции заполнены, текущая заполнена частично. */
export function Pipeline({ stage, progress, note }: Props) {
  return (
    <ol className="pipeline" aria-label="Этапы обработки заявки">
      {STAGES.map((name, index) => {
        const isDone = index < stage || (index === stage && progress === 1)
        const isCurrent = index === stage && !isDone
        const fill = isDone ? 1 : isCurrent ? progress : 0
        const caption = isDone ? 'Готово' : isCurrent ? note : 'Впереди'

        return (
          <li
            key={name}
            className={isCurrent ? 'stage stage-current' : isDone ? 'stage stage-done' : 'stage'}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span className="pipe" aria-hidden="true">
              <span className="pipe-fill" style={{ '--fill': fill } as CSSProperties} />
            </span>
            <span className="stage-name">{name}</span>
            <span className="stage-note">{caption}</span>
          </li>
        )
      })}
    </ol>
  )
}
