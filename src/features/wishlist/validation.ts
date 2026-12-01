import type { WishPriority, WishStatus } from './api'

export const TITLE_MAX = 200
const URL_MAX = 2048
const INT_MAX = 2_147_483_647

export type WishFormValues = {
  title: string
  url: string
  /** Как в поле: «12 500» */
  price: string
  priority: WishPriority
  status: WishStatus
}

export type WishFormErrors = Partial<Record<'title' | 'url' | 'price', string>>

export type WishFormData = { title: string; url: string | null; price_kzt: number | null }

const SPACES = /[\s\u00a0\u202f]/g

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

function isValidHttpUrl(v: string): boolean {
  if (v.length > URL_MAX || /\s/.test(v)) return false
  try {
    const u = new URL(v)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false
    return u.hostname.includes('.') && !u.hostname.startsWith('.') && !u.hostname.endsWith('.')
  } catch {
    return false
  }
}

/** Цена в поле разрешает только цифры; если вставили «12 500,5» — оставляем как есть, ошибка при сохранении. */
export function isDigitsInput(v: string): boolean {
  return /^[\d\s\u00a0\u202f]*$/.test(v)
}

export function validateWish(values: WishFormValues): { errors: WishFormErrors; data: WishFormData | null } {
  const errors: WishFormErrors = {}

  const title = values.title.trim()
  if (!title) errors.title = 'Добавьте название'
  else if (title.length > TITLE_MAX) errors.title = `Не длиннее ${TITLE_MAX} символов (сейчас ${title.length})`

  const url = normalizeUrl(values.url)
  if (url && !isValidHttpUrl(url)) errors.url = 'Похоже, это не ссылка. Пример: https://kaspi.kz/…'

  let price: number | null = null
  const rawPrice = values.price.replace(SPACES, '')
  if (rawPrice) {
    if (!/^\d+$/.test(rawPrice)) errors.price = 'Только целое число, например 12 500'
    else {
      price = Number(rawPrice)
      if (price > INT_MAX) errors.price = 'Слишком большая сумма'
    }
  }

  if (Object.keys(errors).length > 0) return { errors, data: null }
  return { errors, data: { title, url: url || null, price_kzt: price } }
}
