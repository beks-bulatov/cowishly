import { useCallback, useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js'
import { supabase } from './supabase'

export type ListStatus = 'loading' | 'ready' | 'error'

/** Событие Realtime + имя таблицы, из которой оно пришло. */
export type RowChange = RealtimePostgresChangesPayload<Record<string, unknown>> & { table: string }

type Options<T> = {
  /** null — не загружать (например, ещё нет uid). Смена ключа = новая загрузка и новая подписка. */
  key: string | null
  /** Таблицы для postgres_changes (без фильтра: DELETE-события Supabase не фильтрует). */
  tables: readonly string[]
  initial: T
  /** Загрузка данных. Должна быть стабильной (useCallback). */
  load: () => Promise<T>
  /**
   * Что сделать с событием: функция-апдейтер данных, 'reload' — тихо перечитать всё (когда из события
   * нельзя посчитать результат), null — игнорировать. Должна быть стабильной (useCallback).
   */
  onChange: (change: RowChange) => ((prev: T) => T) | 'reload' | null
}

export type RealtimeQuery<T> = {
  status: ListStatus
  data: T
  reload: () => void
  /** Локальные правки после своего insert/update/delete — без ожидания Realtime. */
  setData: Dispatch<SetStateAction<T>>
}

// Уникальный топик на каждую подписку: removeChannel асинхронный (см. ProfilesProvider).
let channelSeq = 0
const RELOAD_DEBOUNCE_MS = 250

/**
 * Данные экрана + Realtime: загрузка, подписка на таблицы, отписка при размонтировании.
 * Переподключение сокета и возврат PWA на экран — тихая догрузка пропущенного.
 */
export function useRealtimeQuery<T>({ key, tables, initial, load, onChange }: Options<T>): RealtimeQuery<T> {
  const [data, setData] = useState<T>(initial)
  const [status, setStatus] = useState<ListStatus>('loading')
  const [attempt, setAttempt] = useState(0)
  const tablesKey = tables.join(',')

  const reload = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    if (key == null) return
    let active = true
    let loaded = false
    let reloadTimer: number | undefined

    /** silent: фоновое обновление — при ошибке не показываем экран ошибки поверх уже загруженного. */
    const run = async (silent: boolean) => {
      try {
        const next = await load()
        if (!active) return
        loaded = true
        setData(next)
        setStatus('ready')
      } catch (e) {
        if (!active) return
        console.error(`[Cowishly] load ${key}:`, e)
        if (!silent || !loaded) setStatus('error')
      }
    }
    const scheduleSilent = () => {
      window.clearTimeout(reloadTimer)
      reloadTimer = window.setTimeout(() => void run(true), RELOAD_DEBOUNCE_MS)
    }

    void run(false)

    let channel = supabase.channel(`rt:${key}:${++channelSeq}`)
    for (const table of tablesKey.split(',')) {
      channel = channel.on<Record<string, unknown>>('postgres_changes', { event: '*', schema: 'public', table }, (payload) => {
        if (!loaded) {
          // Событие пришло до первой загрузки — загрузка и так вернёт свежие данные.
          scheduleSilent()
          return
        }
        const action = onChange({ ...payload, table })
        if (action === 'reload') scheduleSilent()
        else if (action) setData(action)
      })
    }

    let subscribedOnce = false
    channel.subscribe((state) => {
      // Переподключение (iPhone усыпил вкладку) — догружаем пропущенные изменения.
      if (state === 'SUBSCRIBED') {
        if (subscribedOnce) scheduleSilent()
        subscribedOnce = true
      }
    })

    // PWA вернулась на экран — сокет мог быть мёртв всё время в фоне.
    const onVisible = () => {
      if (document.visibilityState === 'visible') scheduleSilent()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      active = false
      window.clearTimeout(reloadTimer)
      document.removeEventListener('visibilitychange', onVisible)
      void supabase.removeChannel(channel)
    }
  }, [key, tablesKey, attempt, load, onChange])

  return { status: key == null ? 'loading' : status, data, reload, setData }
}
