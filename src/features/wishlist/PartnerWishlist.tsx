import { useEffect, useMemo, useRef, useState } from 'react'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { useDismissToast, useToast } from '../../components/ui/useToast'
import { useSignedUrls } from '../../lib/photos'
import { errorCode, isNetworkError } from '../../lib/errors'
import { cancelReservation, isWant, reserveWish, type Wish } from './api'
import { useMyReservations } from './useMyReservations'
import { useWishlist } from './useWishlist'
import { WishCard, WishSkeleton } from './WishCard'

type Props = { partnerId: string; partnerName: string }

/** Список партнёра: «Беру на себя» / «Вы дарите это · Отменить». FAB нет — добавлять можно только себе. */
export function PartnerWishlist({ partnerId, partnerName }: Props) {
  const toast = useToast()
  const dismissToast = useDismissToast()
  const list = useWishlist(partnerId)
  const reservations = useMyReservations()
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set())
  const undoToastId = useRef<number | null>(null)
  const undoItemId = useRef<string | null>(null)

  // Ушли из списка партнёра — тост с «Отменить» бронь убираем: в «Моём» режиме reservations не трогаем.
  useEffect(
    () => () => {
      if (undoToastId.current != null) dismissToast(undoToastId.current)
    },
    [dismissToast],
  )

  // Желание удалили или отметили полученным, пока висит тост «Вы дарите…»: убираем тост, «Отменить» уже неактуально.
  useEffect(() => {
    const id = undoItemId.current
    if (id == null || undoToastId.current == null) return
    if (!list.items.some((w) => w.id === id && isWant(w))) {
      dismissToast(undoToastId.current)
      undoToastId.current = null
      undoItemId.current = null
    }
  }, [list.items, dismissToast])

  const want = useMemo(() => list.items.filter(isWant), [list.items])
  const got = useMemo(() => list.items.filter((w) => !isWant(w)), [list.items])
  const urls = useSignedUrls(list.items.map((w) => w.photo_path))

  const setItemPending = (id: string, on: boolean) =>
    setPending((s) => {
      const next = new Set(s)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })

  const refreshQuietly = async () => {
    try {
      await reservations.refresh()
    } catch (e) {
      console.error('[Cowishly] reservations refresh:', e)
    }
  }

  const cancel = async (w: Wish) => {
    setItemPending(w.id, true)
    try {
      await cancelReservation(w.id)
      await refreshQuietly()
      toast({ text: 'Бронь отменена', icon: 'check-circle' })
    } catch (e) {
      console.error('[Cowishly] cancel reservation:', e)
      toast({ icon: 'alert', text: isNetworkError(e) ? 'Нет связи. Бронь не отменена.' : 'Не удалось отменить. Попробуйте ещё раз.' })
    } finally {
      setItemPending(w.id, false)
    }
  }

  const reserve = async (w: Wish) => {
    setItemPending(w.id, true)
    try {
      await reserveWish(w.id)
      await refreshQuietly()
      undoItemId.current = w.id
      undoToastId.current = toast({
        text: `Вы дарите: ${w.title}`,
        icon: 'gift',
        actionText: 'Отменить',
        duration: 5000,
        onAction: () => void cancel(w),
      })
    } catch (e) {
      console.error('[Cowishly] reserve:', e)
      const code = errorCode(e)
      if (code === '23505') {
        // Уже есть бронь (теоретически только моя, с другого устройства) — подтягиваем.
        await refreshQuietly()
        toast({ icon: 'alert', text: 'Это желание уже забронировано.' })
      } else if (code === '42501') {
        // RLS: желание успели отметить полученным или удалить.
        toast({ icon: 'alert', text: 'Не получилось: желание уже получено или удалено.' })
      } else {
        toast({ icon: 'alert', text: isNetworkError(e) ? 'Нет связи. Попробуйте ещё раз.' : 'Не удалось забронировать. Попробуйте ещё раз.' })
      }
    } finally {
      setItemPending(w.id, false)
    }
  }

  const status = list.status === 'error' || reservations.status === 'error' ? 'error' : list.status === 'ready' && reservations.status === 'ready' ? 'ready' : 'loading'
  const retry = () => {
    if (list.status === 'error') list.reload()
    if (reservations.status === 'error') reservations.reload()
  }

  if (status === 'loading') return <WishSkeleton />
  if (status === 'error') return <ErrorState onRetry={retry} />
  if (list.items.length === 0)
    return (
      <EmptyState
        icon="gift"
        title="Желаний пока нет"
        text={`Когда ${partnerName} добавит желания, они сразу отобразятся здесь — обновлять не нужно.`}
      />
    )

  return (
    <>
      {want.length > 0 && (
        <>
          <div className="section-label">
            {partnerName} хочет <span className="section-label__count">{want.length}</span>
          </div>
          <div className="list">
            {want.map((w) => (
              <WishCard
                key={w.id}
                wish={w}
                mode="partner"
                photoUrl={w.photo_path ? urls[w.photo_path] : null}
                reservedByMe={reservations.ids.has(w.id)}
                pending={pending.has(w.id)}
                onReserve={(x) => void reserve(x)}
                onCancelReserve={(x) => void cancel(x)}
              />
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
              <WishCard key={w.id} wish={w} mode="partner" photoUrl={w.photo_path ? urls[w.photo_path] : null} />
            ))}
          </div>
        </>
      )}
    </>
  )
}
