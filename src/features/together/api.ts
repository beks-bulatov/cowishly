import { supabase } from '../../lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '../../lib/database.types'
import { asBucketStatus } from './labels'

// Data-слой «Вместе». Планы общие: оба пользователя читают и правят всё (RLS).
// update() — только колонки с UPDATE-грантом (title, category, note, status), иначе 42501.
// done_at ставит/сбрасывает триггер БД по status.

export type BucketItem = Tables<'bucket_items'>

const COLUMNS = 'id, title, category, note, status, done_at, created_by, created_at, updated_at'

/** grant update (title, category, note, status) on bucket_items */
export type BucketPatch = Required<Pick<TablesUpdate<'bucket_items'>, 'title' | 'category' | 'note' | 'status'>>

export async function fetchBucket(): Promise<BucketItem[]> {
  const { data, error } = await supabase.from('bucket_items').select(COLUMNS).order('created_at', { ascending: false })
  if (error) throw error
  // «Сделали» сортируются по done_at — порядок запроса этого не учитывает.
  return data.sort(compareBucket)
}

export async function createBucketItem(patch: BucketPatch): Promise<BucketItem> {
  const row: TablesInsert<'bucket_items'> = { title: patch.title, category: patch.category, note: patch.note, status: patch.status }
  const { data, error } = await supabase.from('bucket_items').insert(row).select(COLUMNS).single()
  if (error) throw error
  return data
}

export async function updateBucketItem(id: string, patch: BucketPatch): Promise<BucketItem> {
  const row: BucketPatch = { title: patch.title, category: patch.category, note: patch.note, status: patch.status }
  const { data, error } = await supabase.from('bucket_items').update(row).eq('id', id).select(COLUMNS).single()
  if (error) throw error
  return data
}

/** Отметка «Сделали» / возврат в «Хотим» — только колонка status. */
export async function setBucketStatus(id: string, status: 'want' | 'done'): Promise<BucketItem> {
  const { data, error } = await supabase.from('bucket_items').update({ status }).eq('id', id).select(COLUMNS).single()
  if (error) throw error
  return data
}

export async function deleteBucketItem(id: string): Promise<void> {
  const { error } = await supabase.from('bucket_items').delete().eq('id', id)
  if (error) throw error
}

/** «Хотим» — новые сверху; «Сделали» — недавно сделанные сверху. */
export function compareBucket(a: BucketItem, b: BucketItem): number {
  const sa = asBucketStatus(a.status)
  if (sa === 'done' && asBucketStatus(b.status) === 'done') {
    const da = a.done_at ?? ''
    const db = b.done_at ?? ''
    if (da !== db) return da < db ? 1 : -1
  }
  return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0
}
