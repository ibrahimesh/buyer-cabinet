import type { RefObject } from 'react'
import type { StatusMessage } from '../domain/messages'
import { TRANSITIONS, type OrderView, type Status } from '../domain/workflow'
import { Pipeline } from './Pipeline'

interface Props {
  status: Status
  message: StatusMessage
  view: OrderView
  headingRef: RefObject<HTMLHeadingElement | null>
  onMove: (to: Status) => void
}

function stageNote(status: Status, view: OrderView): string {
  if (status === 'matching') return `${view.matchedCount} из ${view.lines.length} готово`
  if (status === 'decision' || status === 'offer') return 'Ждём вас'
  if (status === 'agreed') return 'После оплаты'
  return 'Сейчас'
}

export function StatusPanel({ status, message, view, headingRef, onMove }: Props) {
  const actions = TRANSITIONS[status].filter((transition) => transition.by === 'buyer')
  const openLine = view.lines.find((line) => line.state === 'searching' || line.state === 'not_found')

  return (
    <section className="status" aria-labelledby="status-title">
      <h2 id="status-title" ref={headingRef} tabIndex={-1}>
        {message.title}
      </h2>
      <p className="status-now">{message.now}</p>
      {openLine && (
        <a className="status-link" href={`#item-${openLine.item.id}`}>
          Показать позицию {openLine.item.id} в списке
        </a>
      )}

      {actions.length > 0 && (
        <div className="status-actions">
          <p className="needs-buyer">Нужен ваш ответ</p>
          {actions.map((action, index) => (
            <button
              key={action.to}
              type="button"
              className={index === 0 ? 'button button-primary' : 'button'}
              onClick={() => onMove(action.to)}
            >
              {action.label}
            </button>
          ))}
        </div>
      )}

      <dl className="status-facts">
        {actions.length === 0 && (
          <div>
            <dt>От вас</dt>
            <dd className={status === 'agreed' ? 'needs-buyer' : undefined}>
              {status === 'agreed' ? 'Оплатите счёт' : 'Ничего не нужно'}
            </dd>
          </div>
        )}
        {message.next && (
          <div>
            <dt>Что дальше</dt>
            <dd>{message.next}</dd>
          </div>
        )}
      </dl>

      {message.stage !== null && (
        <Pipeline stage={message.stage} progress={message.stageProgress} note={stageNote(status, view)} />
      )}
    </section>
  )
}
