import { readFileSync } from 'node:fs'
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'

const body = readFileSync('public/materials/order.json', 'utf8')

beforeEach(() => {
  window.history.replaceState(null, '', '/')
  vi.stubGlobal('fetch', vi.fn(async () => new Response(body)))
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('первый экран: подобрано 9 из 10, у позиции 10 нет цены 0 ₽', async () => {
  render(<App />)
  expect(await screen.findByRole('heading', { name: 'Подобрали 9 из 10 позиций' })).toBeTruthy()

  const row = screen.getByText('Ищем поставщика').closest('tr')!
  expect(within(row).getByText('Цены пока нет, в итог не входит')).toBeTruthy()
  expect(row.textContent).not.toContain('₽')
})

it('кнопка счёта ведёт на PDF и скачивает его', async () => {
  render(<App />)
  const link = await screen.findByRole('link', { name: 'Скачать счёт, PDF' })
  expect(link.getAttribute('href')).toContain('materials/invoice-demo.pdf')
  expect(link.getAttribute('download')).toBe('Счёт DEMO-853933.pdf')
})

it('покупатель убирает позицию и согласует предложение', async () => {
  window.history.replaceState(null, '', '/?state=decision')
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Убрать позицию' }))
  expect(screen.getByRole('heading', { name: 'Предложение готово, проверьте его' })).toBeTruthy()
  expect(screen.getByText('Убрана из заявки')).toBeTruthy()

  await user.click(screen.getByRole('button', { name: 'Согласовать предложение' }))
  expect(screen.getByText('Ждёт оплаты')).toBeTruthy()
  expect(window.location.search).toBe('?state=agreed')
})

it('если заявка не загрузилась, можно повторить', async () => {
  vi.mocked(fetch).mockResolvedValueOnce(new Response('', { status: 500 }))
  const user = userEvent.setup()
  render(<App />)

  await user.click(await screen.findByRole('button', { name: 'Загрузить снова' }))
  expect(await screen.findByRole('heading', { name: 'Подобрали 9 из 10 позиций' })).toBeTruthy()
})
