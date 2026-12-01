import type { BucketCategory, BucketStatus } from './labels'

export const TITLE_MAX = 200
export const NOTE_MAX = 2000

const tooLong = (max: number, n: number) => `Не длиннее ${max} символов (сейчас ${n})`

export type BucketFormValues = { title: string; category: BucketCategory | null; note: string; status: BucketStatus }
export type BucketFormErrors = Partial<Record<'title' | 'category' | 'note', string>>
export type BucketFormData = { title: string; category: BucketCategory; note: string | null; status: BucketStatus }

export function validateBucket(v: BucketFormValues): { errors: BucketFormErrors; data: BucketFormData | null } {
  const errors: BucketFormErrors = {}
  const title = v.title.trim()
  if (!title) errors.title = 'Добавьте название'
  else if (title.length > TITLE_MAX) errors.title = tooLong(TITLE_MAX, title.length)
  if (!v.category) errors.category = 'Выберите категорию'
  const note = v.note.trim()
  if (note.length > NOTE_MAX) errors.note = tooLong(NOTE_MAX, note.length)
  if (Object.keys(errors).length > 0 || !v.category) return { errors, data: null }
  return { errors, data: { title, category: v.category, note: note || null, status: v.status } }
}
