import { useMemo, useState } from 'react'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Icon } from '../../components/ui/Icon'
import { useSignedUrls } from '../../lib/photos'
import { isWant, type Wish } from './api'
import { useWishlist } from './useWishlist'
import { WishCard, WishSkeleton } from './WishCard'
import { WishFormSheet } from './WishFormSheet'

type Props = {
  uid: string
  myName: string | null
  partnerName: string | null
}

type Editing = { wish: Wish | null; key: number } | null

/**
 * «Мой» список. Здесь нет НИ ОДНОГО запроса к reservations и ни одного признака брони:
 * владелец не должен узнать, что ему что-то дарят.
 */
export function MyWishlist({ uid, myName, partnerName }: Props) {
  const { status, items, reload, upsertLocal, removeLocal } = useWishlist(uid)
  const [editing, setEditing] = useState<Editing>(null)

  const want = useMemo(() => items.filter(isWant), [items])
  const got = useMemo(() => items.filter((w) => !isWant(w)), [items])
  const urls = useSignedUrls(items.map((w) => w.photo_path))

  const openNew = () => setEditing({ wish: null, key: Date.now() })
  const openEdit = (wish: Wish) => setEditing({ wish, key: Date.now() })

  let content
  if (status === 'loading') content = <WishSkeleton />
  else if (status === 'error') content = <ErrorState onRetry={reload} />
  else if (items.length === 0)
    content = (
      <EmptyState
        icon="gift"
        title="Здесь пока пусто"
        text={
          partnerName && myName
            ? `Добавьте первое желание — ${partnerName} увидит его у себя во вкладке «${myName}».`
            : 'Добавьте первое желание — партнёр увидит его у себя.'
        }
        action={
          <Button onClick={openNew}>
            <Icon name="plus" size={20} />
            Добавить желание
          </Button>
        }
      />
    )
  else
    content = (
      <>
        {want.length > 0 && (
          <>
            <div className="section-label">
              Хочу <span className="section-label__count">{want.length}</span>
            </div>
            <div className="list">
              {want.map((w) => (
                <WishCard key={w.id} wish={w} mode="mine" photoUrl={w.photo_path ? urls[w.photo_path] : null} onEdit={openEdit} />
              ))}
            </div>
          </>
        )}
        {got.length > 0 && (
          <>
            <div className="section-label">
              Уже получил(а) <span className="section-label__count">{got.length}</span>
            </div>
            <div className="list">
              {got.map((w) => (
                <WishCard key={w.id} wish={w} mode="mine" photoUrl={w.photo_path ? urls[w.photo_path] : null} onEdit={openEdit} />
              ))}
            </div>
          </>
        )}
      </>
    )

  return (
    <>
      {content}
      {status === 'ready' && (
        <button type="button" className="fab" aria-label="Добавить желание" onClick={openNew}>
          <Icon name="plus" />
        </button>
      )}
      {editing && (
        <WishFormSheet
          key={editing.key}
          uid={uid}
          wish={editing.wish}
          onClose={() => setEditing(null)}
          onSaved={upsertLocal}
          onDeleted={removeLocal}
        />
      )}
    </>
  )
}
