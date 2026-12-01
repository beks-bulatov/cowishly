const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']

/** «12 мар 2027» */
export function formatDate(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(d.getTime())) return ''
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

/** «2027-03-12» (колонка date) → [год, месяц 0–11, день] без сдвига часового пояса. */
function parseIsoDate(v: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v)
  if (!m) return null
  const y = Number(m[1])
  const mo = Number(m[2]) - 1
  const d = Number(m[3])
  return mo >= 0 && mo < 12 && d >= 1 && d <= 31 ? [y, mo, d] : null
}

/** «12 мар 2027» для колонки date (без new Date: «2027-03-12» в UTC−X стал бы 11-м). */
export function formatIsoDate(v: string): string {
  const p = parseIsoDate(v)
  return p ? `${p[2]} ${MONTHS[p[1]]} ${p[0]}` : ''
}

/**
 * Диапазон дат поездки: «12–20 мар 2027», «28 фев – 3 мар 2027», «28 дек 2026 – 3 янв 2027»,
 * «с 12 мар 2027», «до 20 мар 2027». Нет дат → «Без дат».
 */
export function formatDateRange(from: string | null | undefined, to: string | null | undefined): string {
  const a = from ? parseIsoDate(from) : null
  const b = to ? parseIsoDate(to) : null
  if (!a && !b) return 'Без дат'
  if (a && !b) return `с ${formatIsoDate(from!)}`
  if (!a && b) return `до ${formatIsoDate(to!)}`
  const [y1, m1, d1] = a!
  const [y2, m2, d2] = b!
  if (y1 === y2 && m1 === m2) return d1 === d2 ? `${d1} ${MONTHS[m1]} ${y1}` : `${d1}\u2013${d2} ${MONTHS[m1]} ${y1}`
  if (y1 === y2) return `${d1} ${MONTHS[m1]} \u2013 ${d2} ${MONTHS[m2]} ${y2}`
  return `${d1} ${MONTHS[m1]} ${y1} \u2013 ${d2} ${MONTHS[m2]} ${y2}`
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
