import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { describeShipping, describeStatus } from './messages'
import { assertTotals, type Order } from './order'
import { canMove, PAYMENT_BY_STATUS, STATUSES, TRANSITIONS, viewOrder } from './workflow'

const order = JSON.parse(readFileSync('public/materials/order.json', 'utf8')) as Order

describe('учебные данные', () => {
  it('суммы строк и итог сходятся: 131 786 ₽', () => {
    expect(() => assertTotals(order)).not.toThrow()
    expect(order.totalKopecks).toBe(13_178_600)
  })

  it('заявка с неверным итогом не проходит проверку', () => {
    expect(() => assertTotals({ ...order, totalKopecks: order.totalKopecks + 1 })).toThrow('Итог заявки')
  })
})

describe('состояния заявки', () => {
  it('при подборе позиция без предложения не попадает в итог', () => {
    const view = viewOrder(order, 'matching')
    expect(view).toMatchObject({ matchedCount: 9, activeCount: 10, totalKopecks: 13_178_600, isTotalFinal: false })
    expect(view.lines.at(-1)).toMatchObject({ state: 'searching', item: { id: 10 } })
  })

  it('до подбора итога нет, и это не ноль', () => {
    const view = viewOrder(order, 'received')
    expect(view.totalKopecks).toBeNull()
    expect(view.hasInvoice).toBe(false)
    expect(view.lines.every((line) => line.state === 'queued')).toBe(true)
  })

  it('убранная позиция не меняет сумму согласованного предложения', () => {
    const view = viewOrder(order, 'offer')
    expect(view).toMatchObject({ activeCount: 9, totalKopecks: 13_178_600, isTotalFinal: true })
  })

  it.each(STATUSES)('для состояния %s есть заголовок и пояснение', (status) => {
    const message = describeStatus(status, order, viewOrder(order, status))
    expect(message.title).not.toBe('')
    expect(message.now).not.toMatch(/undefined|null|NaN/)
  })

  it('сроки отгрузки собраны по группам', () => {
    expect(describeShipping(order)).toBe('позиции 1–7 за 2–3 рабочих дня, позиции 8–9 за 5–7 рабочих дней')
  })
})

describe('переходы', () => {
  it('покупатель не может сам отметить оплату', () => {
    expect(canMove('agreed', 'shipping', 'buyer')).toBe(false)
    expect(canMove('agreed', 'shipping', 'payment')).toBe(true)
  })

  it('оплату просим только после согласования', () => {
    expect(STATUSES.filter((status) => PAYMENT_BY_STATUS[status] === 'due')).toEqual(['agreed'])
  })

  it('отгрузка возможна только из согласованной заявки', () => {
    const sources = STATUSES.filter((status) => TRANSITIONS[status].some((t) => t.to === 'shipping'))
    expect(sources).toEqual(['agreed'])
  })
})
