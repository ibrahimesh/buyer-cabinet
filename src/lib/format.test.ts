import { describe, expect, it } from 'vitest'
import { formatEta, formatMoney, formatRanges, keepUnits, positions } from './format'

const plain = (text: string) => text.replace(/[\u00a0\u202f]/g, ' ')

describe('форматирование', () => {
  it('деньги', () => {
    expect(plain(formatMoney(13_178_600))).toBe('131 786 ₽')
    expect(plain(formatMoney(150))).toBe('1,50 ₽')
  })

  it.each([
    [1, '1 позиция'],
    [3, '3 позиции'],
    [9, '9 позиций'],
    [11, '11 позиций'],
    [21, '21 позиция'],
  ])('%i', (count, expected) => expect(plain(positions(count))).toBe(expected))

  it('диапазоны и сроки', () => {
    expect(formatRanges([1, 2, 3, 8])).toBe('1–3, 8')
    expect(formatEta('2-3 рабочих дня')).toBe('2–3 рабочих дня')
  })

  it('число не отрывается от единицы измерения', () => {
    expect(keepUnits('Труба DN110, 3000 мм')).toBe('Труба DN110, 3000\u00a0мм')
  })
})
