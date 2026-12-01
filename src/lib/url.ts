// Ссылки в формах: автоподстановка https:// и проверка (CHECK в БД: ^https?://\S+, ≤ 2048).

const URL_MAX = 2048

/** «kaspi.kz/shop» → «https://kaspi.kz/shop». Ссылку со схемой не трогаем. */
export function normalizeUrl(raw: string): string {
  const v = raw.trim()
  if (!v) return ''
  if (/^\/\//.test(v)) return `https:${v}`
  if (/^[a-z][a-z\d+.-]*:\/\//i.test(v)) return v
  // «kaspi.kz:8080» без схемы тоже сюда; «mailto:» и т.п. отсеет проверка ниже.
  if (/^[a-z][a-z\d+.-]*:(?!\d)/i.test(v)) return v
  return `https://${v}`
}

export function isValidHttpUrl(v: string): boolean {
  if (v.length > URL_MAX || /\s/.test(v)) return false
  try {
    const u = new URL(v)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false
    return u.hostname.includes('.') && !u.hostname.startsWith('.') && !u.hostname.endsWith('.')
  } catch {
    return false
  }
}
