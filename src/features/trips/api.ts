import { supabase } from '../../lib/supabase'
import type { Tables, TablesInsert, TablesUpdate } from '../../lib/database.types'
import { removeOwnPhotos } from '../../lib/photos'
import { asTripStatus, type TripStatus } from './labels'

// Data-слой поездок и мест. Поездки и места общие: оба пользователя читают и правят всё (RLS).
// update() — только колонки, на которые выдан UPDATE (column grants), иначе 42501.

export type TripRow = Tables<'trips'>
export type Trip = TripRow & { place_count: number }
export type Place = Tables<'places'>

const TRIP_COLUMNS = 'id, country, city, status, date_from, date_to, cover_path, created_by, created_at, updated_at'
const PLACE_COLUMNS = 'id, trip_id, title, category, url, note, photo_path, status, rating, created_by, created_at, updated_at'

/** grant update (country, city, status, date_from, date_to, cover_path) on trips */
export type TripPatch = Required<Pick<TablesUpdate<'trips'>, 'country' | 'city' | 'status' | 'date_from' | 'date_to' | 'cover_path'>>
/** grant update (title, category, url, note, photo_path, status, rating) on places */
export type PlacePatch = Required<Pick<TablesUpdate<'places'>, 'title' | 'category' | 'url' | 'note' | 'photo_path' | 'status' | 'rating'>>
export type PlaceDraft = PlacePatch & { trip_id: string }

/* ----------------------------------- Поездки ----------------------------------- */

/** Все поездки + число мест в каждой (агрегат PostgREST `places(count)`). */
export async function fetchTrips(): Promise<Trip[]> {
  const { data, error } = await supabase
    .from('trips')
    .select(`${TRIP_COLUMNS}, places(count)`)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data.map(({ places, ...t }) => ({ ...t, place_count: places[0]?.count ?? 0 })).sort(compareTrips)
}

export async function fetchTrip(id: string): Promise<TripRow | null> {
  const { data, error } = await supabase.from('trips').select(TRIP_COLUMNS).eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export async function createTrip(patch: TripPatch): Promise<TripRow> {
  const row: TablesInsert<'trips'> = {
    country: patch.country,
    city: patch.city,
    status: patch.status,
    date_from: patch.date_from,
    date_to: patch.date_to,
    cover_path: patch.cover_path,
  }
  const { data, error } = await supabase.from('trips').insert(row).select(TRIP_COLUMNS).single()
  if (error) throw error
  return data
}

export async function updateTrip(id: string, patch: TripPatch): Promise<TripRow> {
  // Явно перечисляем только разрешённые колонки.
  const row: TripPatch = {
    country: patch.country,
    city: patch.city,
    status: patch.status,
    date_from: patch.date_from,
    date_to: patch.date_to,
    cover_path: patch.cover_path,
  }
  const { data, error } = await supabase.from('trips').update(row).eq('id', id).select(TRIP_COLUMNS).single()
  if (error) throw error
  return data
}

/**
 * Удалить поездку: места удаляет БД (on delete cascade). Файлы фото мест и обложки — после
 * удаления строки, только свои (чужие Storage не даст удалить), ошибки игнорируем.
 */
export async function deleteTrip(uid: string, trip: Pick<TripRow, 'id' | 'cover_path'>): Promise<void> {
  let photoPaths: (string | null)[] = []
  try {
    const { data } = await supabase.from('places').select('photo_path').eq('trip_id', trip.id).not('photo_path', 'is', null)
    photoPaths = (data ?? []).map((p) => p.photo_path)
  } catch {
    // Не смогли собрать пути — файлы останутся сиротами, удаление поездки важнее.
  }
  const { error } = await supabase.from('trips').delete().eq('id', trip.id)
  if (error) throw error
  void removeOwnPhotos(uid, [trip.cover_path, ...photoPaths])
}

/** Сортировка внутри группы: «Планируем»/«Были» — по дате начала (без дат — в конце), остальное — новые сверху. */
export function compareTrips(a: TripRow, b: TripRow): number {
  const st = asTripStatus(a.status)
  if (st === asTripStatus(b.status) && st !== 'dream' && (a.date_from || b.date_from)) {
    if (!a.date_from) return 1
    if (!b.date_from) return -1
    if (a.date_from !== b.date_from) {
      // Планируем — ближайшие сверху; были — недавние сверху.
      const asc = a.date_from < b.date_from ? -1 : 1
      return st === 'plan' ? asc : -asc
    }
  }
  return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0
}

export function tripStatusOf(t: Pick<TripRow, 'status'>): TripStatus {
  return asTripStatus(t.status)
}

/* ------------------------------------ Места ------------------------------------ */

export async function fetchPlaces(tripId: string): Promise<Place[]> {
  const { data, error } = await supabase
    .from('places')
    .select(PLACE_COLUMNS)
    .eq('trip_id', tripId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export async function createPlace(draft: PlaceDraft): Promise<Place> {
  const row: TablesInsert<'places'> = {
    trip_id: draft.trip_id,
    title: draft.title,
    category: draft.category,
    url: draft.url,
    note: draft.note,
    photo_path: draft.photo_path,
    status: draft.status,
    rating: draft.rating,
  }
  const { data, error } = await supabase.from('places').insert(row).select(PLACE_COLUMNS).single()
  if (error) throw error
  return data
}

export async function updatePlace(id: string, patch: PlacePatch): Promise<Place> {
  const row: PlacePatch = {
    title: patch.title,
    category: patch.category,
    url: patch.url,
    note: patch.note,
    photo_path: patch.photo_path,
    status: patch.status,
    // Триггер places_normalize и так обнулит оценку у «Хотим»; дублируем, чтобы не упереться в CHECK.
    rating: patch.status === 'visited' ? patch.rating : null,
  }
  const { data, error } = await supabase.from('places').update(row).eq('id', id).select(PLACE_COLUMNS).single()
  if (error) throw error
  return data
}

export async function deletePlace(id: string): Promise<void> {
  const { error } = await supabase.from('places').delete().eq('id', id)
  if (error) throw error
}

/** Новые сверху (как в запросе) — для локальных вставок и Realtime. */
export function comparePlaces(a: Place, b: Place): number {
  return a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0
}
