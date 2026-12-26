import { STATUSES, STATUS_NAMES, type Status } from '../domain/workflow'

interface Props {
  status: Status
  onChange: (status: Status) => void
}

/** Панель для проверяющего. Частью кабинета не является. */
export function DemoBar({ status, onChange }: Props) {
  const index = STATUSES.indexOf(status)
  const previous = STATUSES[index - 1]
  const next = STATUSES[index + 1]

  return (
    <aside className="demo" aria-label="Панель демонстрации">
      <div className="demo-inner">
        <label htmlFor="demo-status">Демо: состояние заявки</label>
        <select id="demo-status" value={status} onChange={(event) => onChange(event.target.value as Status)}>
          {STATUSES.map((value, position) => (
            <option key={value} value={value}>
              {position + 1}. {STATUS_NAMES[value]}
            </option>
          ))}
        </select>
        <button type="button" disabled={!previous} onClick={() => previous && onChange(previous)}>
          Предыдущее
        </button>
        <button type="button" disabled={!next} onClick={() => next && onChange(next)}>
          Следующее
        </button>
      </div>
    </aside>
  )
}
