import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchMyReservationItemIds } from './api'
import type { ListStatus } from '../../lib/useRealtimeQuery'

export type MyReservationsState = {
  status: ListStatus
  /** item_id желаний, которые дарю я */
  ids: ReadonlySet<string>
  /** Перечитать брони (после «Беру на себя» / «Отменить» — reservations не в Realtime). */
  refresh: () => Promise<void>
  reload: () => void
}

/**
 * Мои брони: один запрос `select item_id from reservations` (RLS отдаёт только мои).
 * Хук монтируется ТОЛЬКО в списке партнёра — в режиме «Мой» запросов к reservations нет.
 */
export function useMyReservations(): MyReservationsState {
  const [ids, setIds] = useState<ReadonlySet<string>>(() => new Set())
  const [status, setStatus] = useState<ListStatus>('loading')
  const [attempt, setAttempt] = useState(0)
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const reload = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    let active = true
    fetchMyReservationItemIds().then(
      (list) => {
        if (!active) return
        setIds(new Set(list))
        setStatus('ready')
      },
      (e: unknown) => {
        if (!active) return
        console.error('[Cowishly] reservations:', e)
        setStatus('error')
      },
    )
    return () => {
      active = false
    }
  }, [attempt])

  const refresh = useCallback(async () => {
    // Ушли в «Мой» (например, нажали «Отменить» в тосте уже там) — брони не читаем.
    if (!mounted.current) return
    const list = await fetchMyReservationItemIds()
    if (!mounted.current) return
    setIds(new Set(list))
    setStatus('ready')
  }, [])

  return { status, ids, refresh, reload }
}
