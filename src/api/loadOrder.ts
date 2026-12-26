import { assertTotals, type Order } from '../domain/order'

const materialsUrl = `${import.meta.env.BASE_URL}materials/`

/** Единственное место, которое знает, откуда берётся заявка. С бэкендом изменится только этот файл. */
export async function loadOrder(signal?: AbortSignal): Promise<Order> {
  const response = await fetch(`${materialsUrl}order.json`, { signal })
  if (!response.ok) throw new Error(`Сервер ответил ${response.status}`)
  const order = (await response.json()) as Order
  assertTotals(order)
  return order
}

export function invoiceUrl(order: Order): string {
  return materialsUrl + order.invoice.filename
}
