import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { loadOrder } from './api/loadOrder'
import { DemoBar } from './components/DemoBar'
import { InvoicePanel } from './components/InvoicePanel'
import { ItemsTable } from './components/ItemsTable'
import { Payer } from './components/Payer'
import { StatusPanel } from './components/StatusPanel'
import { describeStatus } from './domain/messages'
import type { Order } from './domain/order'
import { canMove, isStatus, viewOrder, type Status } from './domain/workflow'

/** Состояние из учебных данных: 9 из 10 позиций подобраны. */
const INITIAL_STATUS: Status = 'matching'

function readStatus(): Status {
  const value = new URLSearchParams(window.location.search).get('state')
  return isStatus(value) ? value : INITIAL_STATUS
}

type Loading = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; order: Order }

export function App() {
  const [loading, setLoading] = useState<Loading>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading({ state: 'loading' })
    loadOrder(controller.signal)
      .then((order) => setLoading({ state: 'ready', order }))
      .catch(() => {
        if (!controller.signal.aborted) setLoading({ state: 'failed' })
      })
    return () => controller.abort()
  }, [attempt])

  if (loading.state === 'loading') {
    return <p className="notice" role="status">Загружаем заявку…</p>
  }
  if (loading.state === 'failed') {
    return (
      <div className="notice" role="alert">
        <p>Заявка не загрузилась. Проверьте соединение и попробуйте ещё раз.</p>
        <button type="button" className="button button-primary" onClick={() => setAttempt((n) => n + 1)}>
          Загрузить снова
        </button>
      </div>
    )
  }
  return <Cabinet order={loading.order} />
}

function Cabinet({ order }: { order: Order }) {
  const [status, setStatus] = useState<Status>(readStatus)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const view = useMemo(() => viewOrder(order, status), [order, status])
  const message = describeStatus(status, order, view)

  // Состояние хранится в адресе: ссылкой на любой экран можно поделиться.
  const show = useCallback((next: Status) => {
    const url = new URL(window.location.href)
    url.searchParams.set('state', next)
    window.history.replaceState(null, '', url)
    setStatus(next)
  }, [])

  const moveByBuyer = (to: Status) => {
    if (!canMove(status, to, 'buyer')) return
    show(to)
    // Кнопка исчезает вместе со старым состоянием, поэтому переводим фокус на новый заголовок.
    requestAnimationFrame(() => headingRef.current?.focus())
  }

  return (
    <>
      <DemoBar status={status} onChange={show} />
      <header className="top">
        <p className="top-name">Кабинет покупателя</p>
        <p className="top-payer">{order.payer.name}</p>
      </header>
      <main>
        <h1>Заявка №&nbsp;{order.number}</h1>
        <p className="visually-hidden" role="status">{message.title}</p>
        <div className="lead">
          <StatusPanel status={status} message={message} view={view} headingRef={headingRef} onMove={moveByBuyer} />
          <InvoicePanel order={order} status={status} view={view} />
        </div>
        <ItemsTable view={view} />
        <Payer payer={order.payer} />
      </main>
    </>
  )
}
