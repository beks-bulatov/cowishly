import type { IconName } from '../../components/ui/icons'

// Ключи статусов и категорий «Вместе» в БД (CHECK) → русские подписи и иконки.

export type BucketStatus = 'want' | 'done'
export type BucketCategory = 'restaurant' | 'movie' | 'experience' | 'other'

export const BUCKET_STATUS: Record<BucketStatus, string> = { want: 'Хотим', done: 'Сделали' }

export const BUCKET_CATEGORIES: readonly BucketCategory[] = ['restaurant', 'movie', 'experience', 'other']

export const BUCKET_CATEGORY: Record<BucketCategory, { label: string; icon: IconName }> = {
  restaurant: { label: 'Ресторан', icon: 'food' },
  movie: { label: 'Фильм', icon: 'film' },
  experience: { label: 'Опыт', icon: 'sparkles' },
  other: { label: 'Другое', icon: 'other' },
}

export function asBucketStatus(v: string | null | undefined): BucketStatus {
  return v === 'done' ? 'done' : 'want'
}
export function isBucketCategory(v: string | null | undefined): v is BucketCategory {
  return v === 'restaurant' || v === 'movie' || v === 'experience' || v === 'other'
}
