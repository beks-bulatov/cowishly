import { useCallback } from 'react'
import { useRealtimeQuery, type ListStatus, type RowChange } from '../../lib/useRealtimeQuery'
import { comparePlaces, fetchPlaces, fetchTrip, type Place, type TripRow } from './api'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const TABLES = ['trips', 'places'] as const

export type TripDetailData = {
  /** null — поездки нет (удалена или неверная ссылка) */
  trip: TripRow | null
  places: Place[]
}
const EMPTY: TripDetailData = { trip: null, places: [] }

function isPlaceRow(v: unknown): v is Place {
  return typeof v === 'object' && v !== null && 'id' in v && 'trip_id' in v && 'title' in v
}
function isTripRow(v: unknown): v is TripRow {
  return typeof v === 'object' && v !== null && 'id' in v && 'country' in v && 'city' in v
}

function upsertPlace(list: Place[], p: Place): Place[] {
  const next = list.filter((x) => x.id !== p.id)
  next.push(p)
  return next.sort(comparePlaces)
}

export type TripDetailState = {
  status: ListStatus
  trip: TripRow | null
  places: Place[]
  reload: () => void
  setTrip: (t: TripRow) => void
  upsertPlaceLocal: (p: Place) => void
  removePlaceLocal: (id: string) => void
}

/**
 * Поездка и её места + Realtime. Подписка без фильтра (DELETE не фильтруется):
 * INSERT/UPDATE проверяем по trip_id, DELETE — по id.
 */
export function useTripDetail(tripId: string): TripDetailState {
  const load = useCallback(async (): Promise<TripDetailData> => {
    // Битая ссылка (#/trips/abc): Postgres ответил бы 22P02, а экран показал бы «нет сети». Сразу «не найдено».
    if (!UUID_RE.test(tripId)) return { trip: null, places: [] }
    const [trip, places] = await Promise.all([fetchTrip(tripId), fetchPlaces(tripId)])
    return { trip, places: trip ? places : [] }
  }, [tripId])

  const onChange = useCallback(
    (change: RowChange) => {
      if (change.table === 'trips') {
        if (change.eventType === 'DELETE') {
          return (change.old as Partial<TripRow>).id === tripId ? () => EMPTY : null
        }
        const row = change.new
        return isTripRow(row) && row.id === tripId ? (d: TripDetailData) => ({ ...d, trip: row }) : null
      }
      if (change.eventType === 'DELETE') {
        const id = (change.old as Partial<Place>).id
        return id ? (d: TripDetailData) => ({ ...d, places: d.places.filter((p) => p.id !== id) }) : null
      }
      const row = change.new
      if (!isPlaceRow(row)) return null
      if (row.trip_id === tripId) return (d: TripDetailData) => ({ ...d, places: upsertPlace(d.places, row) })
      return (d: TripDetailData) => (d.places.some((p) => p.id === row.id) ? { ...d, places: d.places.filter((p) => p.id !== row.id) } : d)
    },
    [tripId],
  )

  const { status, data, reload, setData } = useRealtimeQuery<TripDetailData>({
    key: `trip:${tripId}`,
    tables: TABLES,
    initial: EMPTY,
    load,
    onChange,
  })

  const setTrip = useCallback((t: TripRow) => setData((d) => ({ ...d, trip: t })), [setData])
  const upsertPlaceLocal = useCallback((p: Place) => setData((d) => ({ ...d, places: upsertPlace(d.places, p) })), [setData])
  const removePlaceLocal = useCallback((id: string) => setData((d) => ({ ...d, places: d.places.filter((p) => p.id !== id) })), [setData])

  return { status, trip: data.trip, places: data.places, reload, setTrip, upsertPlaceLocal, removePlaceLocal }
}
