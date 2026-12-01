import { useCallback, useEffect, useState } from 'react'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'
import { compareWishes, fetchWishes, type Wish } from './api'

export type ListStatus = 'loading' | 'ready' | 'error'

export type WishlistState = {
  status: ListStatus
  items: Wish[]
  reload: () => void
  /** Локально вставить/обновить строку (после своего insert/update — без ожидания Realtime). */
  upsertLocal: (w: Wish) => void
  removeLocal: (id: string) => void
}

// Уникальный топик на каждую подписку: removeChannel асинхронный (см. ProfilesProvider).
let channelSeq = 0

function upsert(list: Wish[], w: Wish): Wish[] {
  const next = list.filter((x) => x.id !== w.id)
  next.push(w)
  return next.sort(compareWishes)
}

function isWishRow(v: unknown): v is Wish {
  return typeof v === 'object' && v !== null && 'id' in v && 'owner_id' in v && 'title' in v
}

/**
 * Список желаний владельца + Realtime (insert/update/delete) без перезагрузки.
 * Подписка без фильтра: DELETE-события в Supabase не фильтруются по колонкам, а таблицу
 * и так читают оба. Владельца проверяем в обработчике.
 */
export function useWishlist(ownerId: string | null): WishlistState {
  const [items, setItems] = useState<Wish[]>([])
  const [status, setStatus] = useState<ListStatus>('loading')
  const [attempt, setAttempt] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!ownerId) return
    let active = true
    let loaded = false

    /** silent: фоновое обновление — при ошибке не показываем экран ошибки поверх уже загруженного списка. */
    const load = async (silent: boolean) => {
      try {
        const rows = await fetchWishes(ownerId)
        if (!active) return
        loaded = true
        setItems(rows)
        setStatus('ready')
      } catch (e) {
        if (!active) return
        console.error('[Cowishly] wishlist:', e)
        if (!silent || !loaded) setStatus('error')
      }
    }

    void load(false)

    const onChange = (payload: RealtimePostgresChangesPayload<Wish>) => {
      if (payload.eventType === 'DELETE') {
        const id = (payload.old as Partial<Wish>).id
        if (id) setItems((list) => list.filter((w) => w.id !== id))
        return
      }
      const row = payload.new
      if (!isWishRow(row)) return
      if (row.owner_id === ownerId) setItems((list) => upsert(list, row))
      else setItems((list) => (list.some((w) => w.id === row.id) ? list.filter((w) => w.id !== row.id) : list))
    }

    let subscribedOnce = false
    const channel = supabase
      .channel(`wishlist:${ownerId}:${++channelSeq}`)
      .on<Wish>('postgres_changes', { event: '*', schema: 'public', table: 'wishlist_items' }, onChange)
      .subscribe((state) => {
        // Переподключение (iPhone усыпил вкладку) — догружаем пропущенные изменения.
        if (state === 'SUBSCRIBED') {
          if (subscribedOnce) void load(true)
          subscribedOnce = true
        }
      })

    // PWA вернулась на экран — сокет мог быть мёртв всё время в фоне.
    const onVisible = () => {
      if (document.visibilityState === 'visible') void load(true)
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
      void supabase.removeChannel(channel)
    }
  }, [ownerId, attempt])

  const upsertLocal = useCallback((w: Wish) => setItems((list) => upsert(list, w)), [])
  const removeLocal = useCallback((id: string) => setItems((list) => list.filter((w) => w.id !== id)), [])

  return { status: ownerId ? status : 'loading', items, reload, upsertLocal, removeLocal }
}
