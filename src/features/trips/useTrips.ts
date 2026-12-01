import { useCallback } from 'react'
import { useRealtimeQuery, type ListStatus, type RowChange } from '../../lib/useRealtimeQuery'
import { compareTrips, fetchTrips, type Trip, type TripRow } from './api'

const TABLES = ['trips', 'places'] as const
const EMPTY: Trip[] = []

function isTripRow(v: unknown): v is TripRow {
  return typeof v === 'object' && v !== null && 'id' in v && 'country' in v && 'city' in v
}

function upsertTrip(list: Trip[], row: TripRow): Trip[] {
  const prev = list.find((t) => t.id === row.id)
  const next = list.filter((t) => t.id !== row.id)
  next.push({ ...row, place_count: prev?.place_count ?? 0 })
  return next.sort(compareTrips)
}

export type TripsState = {
  status: ListStatus
  trips: Trip[]
  reload: () => void
  upsertLocal: (t: TripRow) => void
}

/**
 * Все поездки + Realtime. trips — применяем событие сразу; places — тихо перечитываем список
 * (DELETE места приходит только с id, без trip_id — счётчик иначе не пересчитать).
 */
export function useTrips(): TripsState {
  const onChange = useCallback((change: RowChange) => {
    if (change.table === 'places') return 'reload' as const
    if (change.eventType === 'DELETE') {
      const id = (change.old as Partial<TripRow>).id
      return id ? (list: Trip[]) => list.filter((t) => t.id !== id) : null
    }
    const row = change.new
    return isTripRow(row) ? (list: Trip[]) => upsertTrip(list, row) : null
  }, [])

  const { status, data, reload, setData } = useRealtimeQuery<Trip[]>({
    key: 'trips',
    tables: TABLES,
    initial: EMPTY,
    load: fetchTrips,
    onChange,
  })
  const upsertLocal = useCallback((t: TripRow) => setData((list) => upsertTrip(list, t)), [setData])
  return { status, trips: data, reload, upsertLocal }
}
