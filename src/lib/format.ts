const NBSP = '\u00a0'

const whole = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })
const withKopecks = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 2 })

/** 13178600 → «131 786 ₽». Копейки показываем, только если они есть. */
export function formatMoney(kopecks: number): string {
  const formatter = kopecks % 100 === 0 ? whole : withKopecks
  return `${formatter.format(kopecks / 100)}${NBSP}₽`
}

/** plural(9, ['позиция', 'позиции', 'позиций']) → «9 позиций» */
export function plural(count: number, forms: [string, string, string]): string {
  const lastTwo = count % 100
  const last = count % 10
  const form =
    lastTwo >= 11 && lastTwo <= 14 ? forms[2] : last === 1 ? forms[0] : last >= 2 && last <= 4 ? forms[1] : forms[2]
  return `${count}${NBSP}${form}`
}

export const positions = (count: number) => plural(count, ['позиция', 'позиции', 'позиций'])

/** «2-3 рабочих дня» → «2–3 рабочих дня»: в диапазоне нужно тире, а не дефис. */
export function formatEta(eta: string): string {
  return eta.replace(/(\d)-(\d)/g, '$1–$2')
}

/** [1, 2, 3, 8] → «1–3, 8» */
export function formatRanges(ids: number[]): string {
  const ranges: [number, number][] = []
  for (const id of [...ids].sort((a, b) => a - b)) {
    const last = ranges.at(-1)
    if (last && id === last[1] + 1) last[1] = id
    else ranges.push([id, id])
  }
  return ranges.map(([from, to]) => (from === to ? `${from}` : `${from}–${to}`)).join(', ')
}

/** Не даёт числу оторваться от единицы измерения при переносе: «3000 мм», «3 м». */
export function keepUnits(name: string): string {
  return name.replace(/(\d) (мм|м)(?![а-яё])/gi, `$1${NBSP}$2`)
}
