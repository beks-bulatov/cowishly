import { useCallback } from 'react'
import { useRealtimeQuery, type ListStatus, type RowChange } from '../../lib/useRealtimeQuery'
import { compareBucket, fetchBucket, type BucketItem } from './api'

const TABLES = ['bucket_items'] as const
const EMPTY: BucketItem[] = []

function isBucketRow(v: unknown): v is BucketItem {
  return typeof v === 'object' && v !== null && 'id' in v && 'title' in v && 'status' in v && 'created_at' in v
}

export function upsertBucket(list: BucketItem[], row: BucketItem): BucketItem[] {
  return [...list.filter((b) => b.id !== row.id), row].sort(compareBucket)
}

export type BucketState = {
  status: ListStatus
  items: BucketItem[]
  reload: () => void
  upsertLocal: (b: BucketItem) => void
  /** Поменять отдельные поля поверх актуальной строки (не затирая свежие Realtime-правки). */
  patchLocal: (id: string, patch: Partial<BucketItem>) => void
  removeLocal: (id: string) => void
}

/** Все планы «Вместе» + Realtime (события применяем сразу, без перечитывания). */
export function useBucket(): BucketState {
  const onChange = useCallback((change: RowChange) => {
    if (change.eventType === 'DELETE') {
      const id = (change.old as Partial<BucketItem>).id
      return id ? (list: BucketItem[]) => list.filter((b) => b.id !== id) : null
    }
    const row = change.new
    return isBucketRow(row) ? (list: BucketItem[]) => upsertBucket(list, row) : null
  }, [])

  const { status, data, reload, setData } = useRealtimeQuery<BucketItem[]>({
    key: 'bucket',
    tables: TABLES,
    initial: EMPTY,
    load: fetchBucket,
    onChange,
  })
  const upsertLocal = useCallback((b: BucketItem) => setData((list) => upsertBucket(list, b)), [setData])
  const patchLocal = useCallback(
    (id: string, patch: Partial<BucketItem>) =>
      setData((list) => {
        const cur = list.find((b) => b.id === id)
        return cur ? upsertBucket(list, { ...cur, ...patch }) : list
      }),
    [setData],
  )
  const removeLocal = useCallback((id: string) => setData((list) => list.filter((b) => b.id !== id)), [setData])
  return { status, items: data, reload, upsertLocal, patchLocal, removeLocal }
}
