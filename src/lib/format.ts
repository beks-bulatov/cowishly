const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

/** «12 мар 2027» */
export function formatDate(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

/** plural(5, 'место', 'места', 'мест') → «5 мест» */
export function plural(n: number, one: string, few: string, many: string): string {
  const m10 = n % 10
  const m100 = n % 100
  if (m10 === 1 && m100 !== 11) return `${n} ${one}`
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `${n} ${few}`
  return `${n} ${many}`
}

/** Первая буква имени для аватара-инициала. */
export function initial(name: string | null | undefined): string {
  const ch = name?.trim().charAt(0) ?? ''
  return ch ? ch.toLocaleUpperCase('ru-RU') : '?'
}

const priceFormatter = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })

/** «12 500 ₸» (неразрывные пробелы). null → «Цена не указана». */
export function formatPrice(value: number | null | undefined): string {
  if (value == null) return 'Цена не указана'
  return `${priceFormatter.format(value)}\u00a0₸`
}

/** Группировка разрядов без знака валюты — для поля ввода цены: «12 500». */
export function formatDigits(digits: string): string {
  if (!digits) return ''
  return priceFormatter.format(Number(digits))
}

/** Домен ссылки без www: «kaspi.kz». Невалидная ссылка → null. */
export function urlDomain(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const host = new URL(url).hostname
    return host.replace(/^www\./i, '') || null
  } catch {
    return null
  }
}

/** Ссылку можно открыть, только если это http(s). Защита от javascript: и т.п. */
export function safeHttpUrl(url: string | null | undefined): string | null {
  if (!url) return null
  try {
    const u = new URL(url)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : null
  } catch {
    return null
  }
}
