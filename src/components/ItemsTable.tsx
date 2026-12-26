import type { OrderView, Line, LineState } from '../domain/workflow'
import { formatEta, formatMoney, keepUnits, positions } from '../lib/format'

const NO_OFFER: Record<Exclude<LineState, 'matched'>, { title: string; price: string }> = {
  queued: { title: 'Ждёт подбора', price: 'Цена появится после подбора' },
  searching: { title: 'Ищем поставщика', price: 'Цены пока нет, в итог не входит' },
  not_found: { title: 'Поставщик не нашёлся', price: 'Ждёт вашего решения, в итог не входит' },
  removed: { title: 'Убрана из заявки', price: 'Не входит в итог и счёт' },
  stopped: { title: 'Подбор остановлен', price: 'Не входит в итог' },
}

function Row({ line: { item, state } }: { line: Line }) {
  const quantity = `${item.quantity}\u00a0${item.unit}`
  const hasOffer = state === 'matched' && item.unitPriceKopecks !== null && item.lineTotalKopecks !== null

  return (
    <tr id={`item-${item.id}`} className={`row row-${state}`}>
      <td className="cell-id">{item.id}</td>
      <td className="cell-asked" data-label="Вы просили">
        {keepUnits(item.clientName)}
      </td>
      {hasOffer ? (
        <>
          <td className="cell-offer" data-label="Предлагаем">
            {keepUnits(item.supplierName ?? '')}
            <span className="sku">Артикул {item.supplierSku}</span>
          </td>
          <td className="num" data-label="Количество">{quantity}</td>
          <td className="num" data-label="Цена">{formatMoney(item.unitPriceKopecks!)}</td>
          <td className="num cell-total" data-label="Сумма">{formatMoney(item.lineTotalKopecks!)}</td>
          <td className="cell-eta" data-label="Отгрузка">
            {item.shippingEta ? formatEta(item.shippingEta) : 'Срок уточняется'}
          </td>
        </>
      ) : (
        <NoOffer state={state as Exclude<LineState, 'matched'>} quantity={quantity} />
      )}
    </tr>
  )
}

function NoOffer({ state, quantity }: { state: Exclude<LineState, 'matched'>; quantity: string }) {
  const text = NO_OFFER[state]
  return (
    <>
      <td className="cell-offer" data-label="Предлагаем">
        <span className="no-offer">{text.title}</span>
      </td>
      <td className="num" data-label="Количество">{quantity}</td>
      <td className="cell-no-price" data-label="Цена" colSpan={3}>
        {text.price}
      </td>
    </>
  )
}

function totalLabel(view: OrderView): string {
  if (view.totalKopecks === null) return 'Итог появится, когда подберём первые товары'
  if (view.lines.some((line) => line.state === 'stopped')) return `До отмены подобрали ${positions(view.matchedCount)}`
  return `${view.isTotalFinal ? 'Итого за' : 'Итог на сейчас, за'} ${positions(view.matchedCount)}`
}

function totalNote(view: OrderView): string | null {
  const open = view.lines.find((line) => line.state === 'searching' || line.state === 'not_found')
  if (!open) return null
  const start = `Позиция ${open.item.id} ещё без цены.`
  return open.state === 'searching'
    ? `${start} Когда подберём товар, его стоимость добавится к итогу.`
    : `${start} Если убрать её, итог останется таким. Если найдём товар, его стоимость добавится.`
}

export function ItemsTable({ view }: { view: OrderView }) {
  const note = totalNote(view)

  return (
    <section className="items" aria-labelledby="items-title">
      <h2 id="items-title">Товары</h2>
      <p className="items-lead">
        «Вы просили»: название из вашей заявки. «Предлагаем»: товар поставщика, он может называться иначе.
      </p>
      <table>
        <thead>
          <tr>
            <th scope="col">№</th>
            <th scope="col">Вы просили</th>
            <th scope="col">Предлагаем</th>
            <th scope="col" className="num">Количество</th>
            <th scope="col" className="num">Цена</th>
            <th scope="col" className="num">Сумма</th>
            <th scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody>
          {view.lines.map((line) => (
            <Row key={line.item.id} line={line} />
          ))}
        </tbody>
      </table>
      <div className="total">
        <p className="total-label">
          {totalLabel(view)}
        </p>
        {view.totalKopecks !== null && <p className="total-sum">{formatMoney(view.totalKopecks)}</p>}
        {note && <p className="total-note">{note}</p>}
      </div>
    </section>
  )
}
