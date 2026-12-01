import type { IconName } from '../../components/ui/icons'
import { plural } from '../../lib/format'

// Ключи статусов и категорий в БД (CHECK) → русские подписи и иконки.

export type TripStatus = 'dream' | 'plan' | 'visited'
export type PlaceStatus = 'want' | 'visited'
export type PlaceCategory = 'food' | 'view' | 'activity' | 'hotel' | 'shopping'

export const TRIP_STATUSES: readonly TripStatus[] = ['dream', 'plan', 'visited']
/** Порядок групп в списке «Все»: сначала то, что планируем. */
export const TRIP_GROUP_ORDER: readonly TripStatus[] = ['plan', 'dream', 'visited']

export const TRIP_STATUS: Record<TripStatus, { label: string; badge: string }> = {
  dream: { label: 'Мечтаем', badge: 'badge--dream' },
  plan: { label: 'Планируем', badge: 'badge--plan' },
  visited: { label: 'Были', badge: 'badge--done' },
}

export const PLACE_STATUS: Record<PlaceStatus, { label: string; badge: string }> = {
  want: { label: 'Хотим', badge: 'badge--want' },
  visited: { label: 'Были', badge: 'badge--done' },
}

export const PLACE_CATEGORIES: readonly PlaceCategory[] = ['food', 'view', 'activity', 'hotel', 'shopping']

export const PLACE_CATEGORY: Record<PlaceCategory, { label: string; icon: IconName }> = {
  food: { label: 'Еда', icon: 'food' },
  view: { label: 'Вид', icon: 'view' },
  activity: { label: 'Активность', icon: 'activity' },
  hotel: { label: 'Отель', icon: 'hotel' },
  shopping: { label: 'Шопинг', icon: 'shop' },
}

export function asTripStatus(v: string | null | undefined): TripStatus {
  return v === 'plan' || v === 'visited' ? v : 'dream'
}
export function asPlaceStatus(v: string | null | undefined): PlaceStatus {
  return v === 'visited' ? 'visited' : 'want'
}
export function isPlaceCategory(v: string | null | undefined): v is PlaceCategory {
  return v === 'food' || v === 'view' || v === 'activity' || v === 'hotel' || v === 'shopping'
}

/** «1 место», «5 мест», 0 → «Пока без мест». */
export function placesText(n: number): string {
  return n > 0 ? plural(n, 'место', 'места', 'мест') : 'Пока без мест'
}
