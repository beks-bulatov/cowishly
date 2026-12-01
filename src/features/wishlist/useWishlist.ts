import { useCallback } from 'react'
import { useRealtimeQuery, type ListStatus, type RowChange } from '../../lib/useRealtimeQuery'
import { compareWishes, fetchWishes, type Wish } from './api'


export type WishlistState = {
  status: ListStatus
  items: Wish[]
  reload: () => void
  /** Локально вставить/обновить строку (после своего insert/update — без ожидания Realtime). */
  upsertLocal: (w: Wish) => void
  removeLocal: (id: string) => void
}

const TABLES = ['wishlist_items'] as const
const EMPTY: Wish[] = []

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
  const load = useCallback(() => fetchWishes(ownerId ?? ''), [ownerId])
  const onChange = useCallback(
    (change: RowChange) => {
      if (change.eventType === 'DELETE') {
        const id = (change.old as Partial<Wish>).id
        return id ? (list: Wish[]) => list.filter((w) => w.id !== id) : null
      }
      const row = change.new
      if (!isWishRow(row)) return null
      if (row.owner_id === ownerId) return (list: Wish[]) => upsert(list, row)
      // Строка «ушла» к другому владельцу (теоретически) — убираем.
      return (list: Wish[]) => (list.some((w) => w.id === row.id) ? list.filter((w) => w.id !== row.id) : list)
    },
    [ownerId],
  )

  const { status, data, reload, setData } = useRealtimeQuery<Wish[]>({
    key: ownerId ? `wishlist:${ownerId}` : null,
    tables: TABLES,
    initial: EMPTY,
    load,
    onChange,
  })

  const upsertLocal = useCallback((w: Wish) => setData((list) => upsert(list, w)), [setData])
  const removeLocal = useCallback((id: string) => setData((list) => list.filter((w) => w.id !== id)), [setData])

  return { status, items: data, reload, upsertLocal, removeLocal }
}
