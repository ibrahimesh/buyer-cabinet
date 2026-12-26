import type { Order, OrderItem } from './order'
import { isMatched, sumMatched } from './order'

/**
 * Две независимые оси:
 *  - Status        как продавец обрабатывает заявку;
 *  - PaymentStatus что с деньгами.
 * Они связаны в одном месте: отгрузка начинается только после оплаты.
 */
export type Status =
  | 'received'
  | 'matching'
  | 'decision'
  | 'offer'
  | 'agreed'
  | 'shipping'
  | 'completed'
  | 'cancelled'

export type PaymentStatus = 'not_invoiced' | 'preliminary' | 'due' | 'paid' | 'void'

/** Этапы, которые покупатель видит на шкале. Несколько статусов могут относиться к одному этапу. */
export const STAGES = ['Заявка принята', 'Подбор товаров', 'Согласование', 'Отгрузка', 'Завершена'] as const

/** Кто переводит заявку дальше. В кабинете доступны только переходы покупателя. */
export type Actor = 'buyer' | 'seller' | 'payment'

export interface Transition {
  to: Status
  by: Actor
  label: string
}

export const TRANSITIONS: Record<Status, Transition[]> = {
  received: [
    { to: 'matching', by: 'seller', label: 'Начать подбор' },
    { to: 'cancelled', by: 'seller', label: 'Отменить' },
  ],
  matching: [
    { to: 'decision', by: 'seller', label: 'Поставщик не нашёлся' },
    { to: 'offer', by: 'seller', label: 'Все позиции подобраны' },
    { to: 'cancelled', by: 'seller', label: 'Отменить' },
  ],
  decision: [
    { to: 'offer', by: 'buyer', label: 'Убрать позицию' },
    { to: 'matching', by: 'buyer', label: 'Искать дальше' },
  ],
  offer: [
    { to: 'agreed', by: 'buyer', label: 'Согласовать предложение' },
    { to: 'matching', by: 'buyer', label: 'Вернуть в подбор' },
  ],
  agreed: [
    { to: 'shipping', by: 'payment', label: 'Оплата поступила' },
    { to: 'cancelled', by: 'seller', label: 'Отменить' },
  ],
  shipping: [{ to: 'completed', by: 'seller', label: 'Всё отгружено' }],
  completed: [],
  cancelled: [],
}

export function canMove(from: Status, to: Status, by: Actor): boolean {
  return TRANSITIONS[from].some((t) => t.to === to && t.by === by)
}

export const PAYMENT_BY_STATUS: Record<Status, PaymentStatus> = {
  received: 'not_invoiced',
  matching: 'preliminary',
  decision: 'preliminary',
  offer: 'preliminary',
  agreed: 'due',
  shipping: 'paid',
  completed: 'paid',
  cancelled: 'void',
}

/** Порядок в демо-панели и короткие названия состояний. */
export const STATUS_NAMES: Record<Status, string> = {
  received: 'Заявка принята',
  matching: 'Идёт подбор',
  decision: 'Нужно решение покупателя',
  offer: 'Предложение на согласовании',
  agreed: 'Ждём оплату',
  shipping: 'Готовим отгрузку',
  completed: 'Завершена',
  cancelled: 'Отменена',
}

export const STATUSES = Object.keys(STATUS_NAMES) as Status[]

export function isStatus(value: string | null): value is Status {
  return value !== null && value in STATUS_NAMES
}

/** Что показать в строке, для которой нет предложения. */
export type LineState = 'matched' | 'queued' | 'searching' | 'not_found' | 'removed' | 'stopped'

export interface Line {
  item: OrderItem
  state: LineState
}

const UNMATCHED_LINE: Record<Status, LineState> = {
  received: 'queued',
  matching: 'searching',
  decision: 'not_found',
  offer: 'removed',
  agreed: 'removed',
  shipping: 'removed',
  completed: 'removed',
  cancelled: 'stopped',
}

export interface OrderView {
  lines: Line[]
  matchedCount: number
  /** Сколько строк ещё участвует в заявке: убранные покупателем не считаются. */
  activeCount: number
  /** null означает «цен ещё нет». Это не то же самое, что 0 ₽. */
  totalKopecks: number | null
  isTotalFinal: boolean
  hasInvoice: boolean
}

/**
 * Состояние экрана целиком выводится из данных заявки и статуса.
 * Новые цены нигде не придумываются: до подбора предложения скрыты,
 * а позиция без поставщика в итог не попадает.
 */
export function viewOrder(order: Order, status: Status): OrderView {
  const offersReady = status !== 'received'
  const lines = order.items.map<Line>((item) => ({
    item,
    state: offersReady && isMatched(item) ? 'matched' : UNMATCHED_LINE[status],
  }))
  const matched = lines.filter((line) => line.state === 'matched')
  const payment = PAYMENT_BY_STATUS[status]

  return {
    lines,
    matchedCount: matched.length,
    activeCount: lines.filter((line) => line.state !== 'removed').length,
    totalKopecks: matched.length > 0 ? sumMatched(matched.map((line) => line.item)) : null,
    isTotalFinal: !['received', 'matching', 'decision'].includes(status),
    hasInvoice: payment !== 'not_invoiced' && payment !== 'void',
  }
}
