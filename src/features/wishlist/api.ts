import { supabase } from '../../lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '../../lib/database.types'

// Data-слой вишлиста. Компоненты не ходят в supabase напрямую.
//
// Скрытая бронь: функции reservations вызываются ТОЛЬКО из режима «{партнёр}».
// В режиме «Мой» ни один запрос к reservations не выполняется (и RLS всё равно ничего бы не отдал).

export type Wish = Tables<'wishlist_items'>
export type WishStatus = 'want' | 'got'
export type WishPriority = 1 | 2 | 3

const COLUMNS = 'id, owner_id, title, url, price_kzt, photo_path, priority, status, created_at, updated_at'

/** Колонки, на которые выдан UPDATE (column grants). Любая другая → 42501. */
export type WishPatch = Required<Pick<TablesUpdate<'wishlist_items'>, 'title' | 'url' | 'price_kzt' | 'photo_path' | 'priority' | 'status'>>
/** owner_id и status ставит БД (default auth.uid() / 'want'). */
export type WishDraft = Required<Pick<TablesInsert<'wishlist_items'>, 'title' | 'url' | 'price_kzt' | 'photo_path' | 'priority'>>

export async function fetchWishes(ownerId: string): Promise<Wish[]> {
  const { data, error } = await supabase
    .from('wishlist_items')
    .select(COLUMNS)
    .eq('owner_id', ownerId)
    .order('priority', { ascending: false })
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createWish(draft: WishDraft): Promise<Wish> {
  const row: TablesInsert<'wishlist_items'> = {
    title: draft.title,
    url: draft.url,
    price_kzt: draft.price_kzt,
    photo_path: draft.photo_path,
    priority: draft.priority,
  }
  const { data, error } = await supabase.from('wishlist_items').insert(row).select(COLUMNS).single()
  if (error) throw error
  return data
}

export async function updateWish(id: string, patch: WishPatch): Promise<Wish> {
  // Явно перечисляем только разрешённые колонки — лишнее поле сломает запрос (column grants).
  const row: WishPatch = {
    title: patch.title,
    url: patch.url,
    price_kzt: patch.price_kzt,
    photo_path: patch.photo_path,
    priority: patch.priority,
    status: patch.status,
  }
  const { data, error } = await supabase.from('wishlist_items').update(row).eq('id', id).select(COLUMNS).single()
  if (error) throw error
  return data
}

export async function deleteWish(id: string): Promise<void> {
  const { error } = await supabase.from('wishlist_items').delete().eq('id', id)
  if (error) throw error
}

/* ----------------------------- Брони (только режим партнёра) ----------------------------- */

/** Мои брони. RLS отдаёт только строки, где reserved_by = я. */
export async function fetchMyReservationItemIds(): Promise<string[]> {
  const { data, error } = await supabase.from('reservations').select('item_id')
  if (error) throw error
  return data.map((r) => r.item_id)
}

export async function reserveWish(itemId: string): Promise<void> {
  const { error } = await supabase.from('reservations').insert({ item_id: itemId })
  if (error) throw error
}

export async function cancelReservation(itemId: string): Promise<void> {
  const { error } = await supabase.from('reservations').delete().eq('item_id', itemId)
  if (error) throw error
}

/* ----------------------------- Сортировка и разбор ошибок ----------------------------- */

export function isWant(w: Pick<Wish, 'status'>): boolean {
  return w.status !== 'got'
}

/** priority desc, затем created_at desc (как в запросе) — для локальных вставок/Realtime. */
export function compareWishes(a: Wish, b: Wish): number {
  if (a.priority !== b.priority) return b.priority - a.priority
  return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0
}

export function errorCode(e: unknown): string | undefined {
  return typeof e === 'object' && e !== null && 'code' in e && typeof e.code === 'string' ? e.code : undefined
}

export function isNetworkError(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e)
  // Safari: «Load failed», Chrome: «Failed to fetch», Firefox: «NetworkError…». Якоря — чтобы «upload failed» не считался сетью.
  return /(^|:\s*)(load failed|failed to fetch|fetch failed)$|networkerror/i.test(msg.trim())
}
