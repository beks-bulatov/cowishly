import { isValidHttpUrl, normalizeUrl } from '../../lib/url'
import type { PlaceCategory, PlaceStatus, TripStatus } from './labels'

export const NAME_MAX = 100
export const TITLE_MAX = 200
const NOTE_MAX = 2000

const tooLong = (max: number, n: number) => `Не длиннее ${max} символов (сейчас ${n})`

/* ---------------------------------- Поездка ---------------------------------- */

export type TripFormValues = {
  country: string
  city: string
  status: TripStatus
  /** «2027-03-12» или '' */
  dateFrom: string
  dateTo: string
}
export type TripFormErrors = Partial<Record<'country' | 'city' | 'dates', string>>
export type TripFormData = { country: string; city: string; status: TripStatus; date_from: string | null; date_to: string | null }

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function validateTrip(v: TripFormValues): { errors: TripFormErrors; data: TripFormData | null } {
  const errors: TripFormErrors = {}
  const country = v.country.trim()
  const city = v.city.trim()
  if (!country) errors.country = 'Укажите страну'
  else if (country.length > NAME_MAX) errors.country = tooLong(NAME_MAX, country.length)
  if (!city) errors.city = 'Укажите город'
  else if (city.length > NAME_MAX) errors.city = tooLong(NAME_MAX, city.length)

  const from = v.dateFrom && ISO_DATE.test(v.dateFrom) ? v.dateFrom : null
  const to = v.dateTo && ISO_DATE.test(v.dateTo) ? v.dateTo : null
  // ISO-строки сравниваются как даты.
  if (from && to && to < from) errors.dates = 'Дата окончания раньше начала'

  if (Object.keys(errors).length > 0) return { errors, data: null }
  return { errors, data: { country, city, status: v.status, date_from: from, date_to: to } }
}

/* ----------------------------------- Место ----------------------------------- */

export type PlaceFormValues = {
  title: string
  category: PlaceCategory | null
  status: PlaceStatus
  rating: number | null
  url: string
  note: string
}
export type PlaceFormErrors = Partial<Record<'title' | 'category' | 'url' | 'note', string>>
export type PlaceFormData = {
  title: string
  category: PlaceCategory
  status: PlaceStatus
  rating: number | null
  url: string | null
  note: string | null
}

export function validatePlace(v: PlaceFormValues): { errors: PlaceFormErrors; data: PlaceFormData | null } {
  const errors: PlaceFormErrors = {}
  const title = v.title.trim()
  if (!title) errors.title = 'Добавьте название'
  else if (title.length > TITLE_MAX) errors.title = tooLong(TITLE_MAX, title.length)

  if (!v.category) errors.category = 'Выберите категорию'

  const url = normalizeUrl(v.url)
  if (url && !isValidHttpUrl(url)) errors.url = 'Вставьте полную ссылку, начиная с https://'

  const note = v.note.trim()
  if (note.length > NOTE_MAX) errors.note = tooLong(NOTE_MAX, note.length)

  if (Object.keys(errors).length > 0 || !v.category) return { errors, data: null }
  const rating = v.status === 'visited' && v.rating != null && v.rating >= 1 && v.rating <= 5 ? v.rating : null
  return { errors, data: { title, category: v.category, status: v.status, rating, url: url || null, note: note || null } }
}
