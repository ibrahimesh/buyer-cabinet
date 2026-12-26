import { formatEta, formatMoney, formatRanges, positions } from '../lib/format'
import { isMatched, type Order } from './order'
import type { OrderView, PaymentStatus, Status } from './workflow'

export interface StatusMessage {
  title: string
  now: string
  next: string | null
  /** Индекс текущего этапа в STAGES. null: шкалу не показываем. */
  stage: number | null
  /** Доля текущего этапа от 0 до 1. */
  stageProgress: number
}

/** «позиции 1–7 за 2–3 рабочих дня, позиции 8–9 за 5–7 рабочих дней» */
export function describeShipping(order: Order): string {
  const groups = new Map<string, number[]>()
  for (const item of order.items.filter(isMatched)) {
    if (!item.shippingEta) continue
    const eta = formatEta(item.shippingEta).replace(' после оплаты', '')
    groups.set(eta, [...(groups.get(eta) ?? []), item.id])
  }
  return [...groups].map(([eta, ids]) => `позиции ${formatRanges(ids)} за ${eta}`).join(', ')
}

export function describeStatus(status: Status, order: Order, view: OrderView): StatusMessage {
  const all = order.items.length
  const missing = order.items.find((item) => !isMatched(item))
  const missingName = missing ? `«${missing.clientName}»` : ''
  const total = view.totalKopecks === null ? '' : formatMoney(view.totalKopecks)

  switch (status) {
    case 'received':
      return {
        title: 'Заявка у нас, начинаем подбор',
        now: `Проверяем список: ${positions(all)}. Цены появятся здесь по мере подбора.`,
        next: 'Подберём товары у поставщиков и покажем цены со сроками.',
        stage: 0,
        stageProgress: 0.5,
      }
    case 'matching':
      return {
        title: `Подобрали ${view.matchedCount} из ${all} позиций`,
        now: `Ищем поставщика для ${missingName}, ${missing?.quantity} ${missing?.unit} Остальные товары, цены и сроки уже можно проверить.`,
        next: 'Закончим подбор и попросим вас согласовать предложение.',
        stage: 1,
        stageProgress: view.matchedCount / all,
      }
    case 'decision':
      return {
        title: 'Нужно ваше решение по одной позиции',
        now: `Поставщик для ${missingName} пока не нашёлся. Уберите позицию, чтобы согласовать остальные ${view.matchedCount}, или попросите искать дальше.`,
        next: 'Без ответа заявка останется на этом этапе.',
        stage: 1,
        stageProgress: view.matchedCount / all,
      }
    case 'offer':
      return {
        title: 'Предложение готово, проверьте его',
        now: `${positions(view.matchedCount)} на ${total}. Названия у поставщика отличаются от ваших, поэтому сверьте каждую строку.`,
        next: 'После согласования счёт можно будет оплатить.',
        stage: 2,
        stageProgress: 0.5,
      }
    case 'agreed':
      return {
        title: 'Предложение согласовано, ждём оплату',
        now: `Скачайте счёт на ${total}. Состав и цены больше не изменятся.`,
        next: 'Отгрузка начнётся, когда поступит оплата.',
        stage: 3,
        stageProgress: 0,
      }
    case 'shipping':
      return {
        title: 'Оплата получена, готовим отгрузку',
        now: `Отгрузим с момента оплаты: ${describeShipping(order)}.`,
        next: 'Закроем заявку, когда отгрузим все позиции.',
        stage: 3,
        stageProgress: 0.5,
      }
    case 'completed':
      return {
        title: 'Все товары отгружены',
        now: `Заявка закрыта: ${positions(view.matchedCount)} на ${total}. Счёт остаётся в кабинете.`,
        next: null,
        stage: 4,
        stageProgress: 1,
      }
    case 'cancelled':
      return {
        title: 'Заявка отменена',
        now: 'Подбор и отгрузка остановлены. Оплачивать счёт не нужно.',
        next: null,
        stage: null,
        stageProgress: 0,
      }
  }
}

export const PAYMENT_MESSAGES: Record<PaymentStatus, { label: string; hint: string }> = {
  not_invoiced: { label: 'Счёта пока нет', hint: 'Появится, когда подберём первые товары.' },
  preliminary: { label: 'Не оплачен', hint: 'Счёт предварительный. Оплачивайте после согласования.' },
  due: { label: 'Ждёт оплаты', hint: 'Предложение согласовано, счёт можно оплачивать.' },
  paid: { label: 'Оплачен', hint: 'Деньги поступили, от вас больше ничего не нужно.' },
  void: { label: 'Счёт не действует', hint: 'Заявка отменена, не оплачивайте его.' },
}
