import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Icon } from '../components/ui/Icon'
import { LargeHeader } from '../components/ui/LargeHeader'
import { Segment } from '../components/ui/Segment'
import { useToast } from '../components/ui/useToast'
import { setBucketStatus, type BucketItem } from '../features/together/api'
import { BucketCard, BucketSkeleton } from '../features/together/BucketCard'
import { BucketFormSheet } from '../features/together/BucketFormSheet'
import { asBucketStatus, BUCKET_STATUS, type BucketStatus } from '../features/together/labels'
import { useBucket } from '../features/together/useBucket'
import { isNetworkError } from '../lib/errors'
import { useProfiles } from '../profiles/useProfiles'

type Editing = { item: BucketItem | null; key: number } | null

/** «Вместе»: общий bucket list. Вкладка — в адресе: #/together?tab=done. */
export function TogetherScreen() {
  const profiles = useProfiles()
  const { me, partner, toneOf, byId } = profiles
  const { status, items, reload, upsertLocal, patchLocal, removeLocal } = useBucket()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const tab: BucketStatus = params.get('tab') === 'done' ? 'done' : 'want'
  const [editing, setEditing] = useState<Editing>(null)
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set())
  // Актуальный pending для колбэков, созданных раньше (например, «Отменить» в тосте).
  const pendingRef = useRef(pending)
  useEffect(() => {
    pendingRef.current = pending
  }, [pending])

  const byStatus = useMemo(() => {
    const m: Record<BucketStatus, BucketItem[]> = { want: [], done: [] }
    for (const b of items) m[asBucketStatus(b.status)].push(b)
    return m
  }, [items])

  const setTab = (t: BucketStatus) => {
    if (t === tab) return
    setParams(t === 'done' ? { tab: 'done' } : {}, { replace: true })
  }

  const setItemPending = useCallback((id: string, on: boolean) => {
    setPending((s) => {
      const next = new Set(s)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])

  /**
   * Сменить статус: сразу на экране (оптимистично), при ошибке — вернуть как было.
   * done_at ставит триггер БД; локально — текущее время, пока не пришёл ответ.
   */
  const changeStatus = useCallback(
    async (item: BucketItem, next: BucketStatus): Promise<BucketItem | null> => {
      setItemPending(item.id, true)
      patchLocal(item.id, { status: next, done_at: next === 'done' ? new Date().toISOString() : null })
      try {
        const saved = await setBucketStatus(item.id, next)
        upsertLocal(saved)
        return saved
      } catch (e) {
        console.error('[Cowishly] bucket status:', e)
        // Откатываем только статус — остальные поля могли обновиться у партнёра через Realtime.
        patchLocal(item.id, { status: item.status, done_at: item.done_at })
        toast({ icon: 'alert', text: isNetworkError(e) ? 'Нет связи. Статус не изменился.' : 'Не удалось изменить. Попробуйте ещё раз.' })
        return null
      } finally {
        setItemPending(item.id, false)
      }
    },
    [setItemPending, upsertLocal, patchLocal, toast],
  )

  const onToggle = useCallback(
    async (item: BucketItem) => {
      if (pending.has(item.id)) return
      const prev = asBucketStatus(item.status)
      const next: BucketStatus = prev === 'done' ? 'want' : 'done'
      const saved = await changeStatus(item, next)
      if (!saved) return
      toast({
        text: next === 'done' ? `Отмечено: ${item.title}` : `Вернули в «Хотим»: ${item.title}`,
        icon: next === 'done' ? 'check-circle' : 'refresh',
        actionText: 'Отменить',
        onAction: () => {
          if (pendingRef.current.has(saved.id)) return
          void changeStatus(saved, prev)
        },
      })
    },
    [pending, changeStatus, toast],
  )

  const openNew = () => setEditing({ item: null, key: Date.now() })
  const openEdit = useCallback((item: BucketItem) => setEditing({ item, key: Date.now() }), [])

  const sub = me && partner ? `Общие планы — ${me.display_name} и ${partner.display_name}` : 'Общие планы на двоих'
  const pair = me ? (
    <span className="avatar-pair" aria-hidden="true">
      <Avatar name={me.display_name} size="md" tone={toneOf(me.id)} path={me.avatar_path} />
      {partner && <Avatar name={partner.display_name} size="md" tone={toneOf(partner.id)} path={partner.avatar_path} />}
    </span>
  ) : undefined

  const list = byStatus[tab]
  const card = (b: BucketItem) => {
    const author = byId(b.created_by)
    return (
      <BucketCard
        key={b.id}
        item={b}
        author={author}
        authorTone={toneOf(author?.id)}
        pending={pending.has(b.id)}
        onToggle={(i) => void onToggle(i)}
        onEdit={openEdit}
      />
    )
  }

  let content
  if (status === 'loading') content = <BucketSkeleton />
  else if (status === 'error') content = <ErrorState onRetry={reload} />
  else if (items.length === 0)
    content = (
      <EmptyState
        icon="heart"
        title="Общих планов пока нет"
        text="Ресторан, фильм или приключение — начните с чего-нибудь одного."
        action={
          <Button onClick={openNew}>
            <Icon name="plus" size={20} />
            Добавить план
          </Button>
        }
      />
    )
  else if (list.length === 0 && tab === 'done')
    content = (
      <EmptyState
        quiet
        icon="check-circle"
        title="Пока ничего не сделали"
        text="Отметьте план кружком слева — он появится здесь."
        action={
          <Button variant="secondary" size="sm" onClick={() => setTab('want')}>
            К планам
          </Button>
        }
      />
    )
  else if (list.length === 0)
    content = (
      <EmptyState
        quiet
        icon="heart"
        title="Всё сделано!"
        text="Придумайте, что ещё сделать вместе."
        action={
          <Button variant="secondary" size="sm" onClick={openNew}>
            Добавить план
          </Button>
        }
      />
    )
  else content = <div className="list mt-4">{list.map(card)}</div>

  return (
    <>
      <LargeHeader title="Вместе" sub={sub} right={status === 'error' || (status === 'ready' && items.length === 0) ? undefined : pair} />
      {status !== 'error' && (
        <Segment<BucketStatus>
          label="Статус"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'want', label: BUCKET_STATUS.want, count: status === 'ready' ? byStatus.want.length : undefined },
            { value: 'done', label: BUCKET_STATUS.done, count: status === 'ready' ? byStatus.done.length : undefined },
          ]}
        />
      )}
      {content}
      {status === 'ready' && (
        <button type="button" className="fab" aria-label="Добавить план" onClick={openNew}>
          <Icon name="plus" />
        </button>
      )}
      {editing && (
        <BucketFormSheet
          key={editing.key}
          item={editing.item}
          onClose={() => setEditing(null)}
          onSaved={upsertLocal}
          onDeleted={removeLocal}
        />
      )}
    </>
  )
}
