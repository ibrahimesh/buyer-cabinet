import { invoiceUrl } from '../api/loadOrder'
import { PAYMENT_MESSAGES } from '../domain/messages'
import type { Order } from '../domain/order'
import { PAYMENT_BY_STATUS, type OrderView, type Status } from '../domain/workflow'
import { formatMoney, positions } from '../lib/format'

interface Props {
  order: Order
  status: Status
  view: OrderView
}

export function InvoicePanel({ order, status, view }: Props) {
  const payment = PAYMENT_BY_STATUS[status]
  const { label, hint } = PAYMENT_MESSAGES[payment]

  return (
    <section className="invoice" aria-labelledby="invoice-title">
      <h2 id="invoice-title">Счёт и оплата</h2>
      {view.hasInvoice && view.totalKopecks !== null && (
        <>
          <p className="invoice-sum">{formatMoney(view.totalKopecks)}</p>
          <p className="invoice-scope">
            {view.isTotalFinal ? 'Итог за ' : 'Пока за '}
            {positions(view.matchedCount)} из {view.lines.length}
          </p>
        </>
      )}
      <p className={`payment payment-${payment}`}>{label}</p>
      <p className="invoice-hint">{hint}</p>
      {view.hasInvoice && (
        <>
          <a
            className={status === 'agreed' ? 'button button-primary' : 'button'}
            href={invoiceUrl(order)}
            download={`Счёт ${order.invoice.number}.pdf`}
          >
            Скачать счёт, PDF
          </a>
          <p className="fine">
            {order.invoice.number}. {order.invoice.note}
          </p>
        </>
      )}
    </section>
  )
}
