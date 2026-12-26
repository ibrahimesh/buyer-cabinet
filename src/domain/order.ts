/** Заявка в том виде, в каком её отдаёт учётная система. Деньги хранятся в копейках. */
export interface OrderItem {
  id: number
  clientName: string
  supplierName: string | null
  supplierSku: string | null
  quantity: number
  unit: string
  unitPriceKopecks: number | null
  lineTotalKopecks: number | null
  shippingEta: string | null
  status: 'matched' | 'pending'
}

export interface MatchedItem extends OrderItem {
  supplierName: string
  unitPriceKopecks: number
  lineTotalKopecks: number
  status: 'matched'
}

export interface Order {
  number: string
  totalKopecks: number
  payer: { name: string; inn: string; kpp: string; address: string; email: string; note: string }
  invoice: { number: string; filename: string; note: string }
  items: OrderItem[]
}

export function isMatched(item: OrderItem): item is MatchedItem {
  return item.status === 'matched' && item.supplierName !== null && item.lineTotalKopecks !== null
}

export function sumMatched(items: OrderItem[]): number {
  return items.filter(isMatched).reduce((sum, item) => sum + item.lineTotalKopecks, 0)
}

/**
 * Сверяет суммы перед показом. Лучше сообщить об ошибке,
 * чем показать покупателю цифры, которые не сходятся со счётом.
 */
export function assertTotals(order: Order): void {
  for (const item of order.items.filter(isMatched)) {
    if (item.unitPriceKopecks * item.quantity !== item.lineTotalKopecks) {
      throw new Error(`Сумма позиции ${item.id} не равна цене, умноженной на количество`)
    }
  }
  if (sumMatched(order.items) !== order.totalKopecks) {
    throw new Error('Итог заявки не равен сумме подобранных позиций')
  }
}
