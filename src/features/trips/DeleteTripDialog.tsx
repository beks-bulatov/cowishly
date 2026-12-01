import { useState } from 'react'
import { Dialog } from '../../components/ui/Dialog'
import { useToast } from '../../components/ui/useToast'
import { isNetworkError } from '../../lib/errors'
import { plural } from '../../lib/format'
import { deleteTrip, type TripRow } from './api'

type Props = {
  open: boolean
  uid: string
  trip: Pick<TripRow, 'id' | 'city' | 'cover_path'> | null
  placeCount: number
  onCancel: () => void
  onDeleted: (id: string) => void
}

function dialogText(city: string, n: number): string {
  if (n <= 0) return `«${city}» удалится для вас обоих. Это нельзя отменить.`
  if (n === 1) return `«${city}» и место в ней удалятся для вас обоих. Это нельзя отменить.`
  return `«${city}» и все ${plural(n, 'место', 'места', 'мест')} в ней удалятся для вас обоих. Это нельзя отменить.`
}

/** Подтверждение удаления поездки: места удаляются каскадом в БД, свои файлы фото — следом. */
export function DeleteTripDialog({ open, uid, trip, placeCount, onCancel, onDeleted }: Props) {
  const toast = useToast()
  const [deleting, setDeleting] = useState(false)

  const onConfirm = async () => {
    if (!trip || deleting) return
    setDeleting(true)
    try {
      await deleteTrip(uid, trip)
    } catch (err) {
      console.error('[Cowishly] delete trip:', err)
      setDeleting(false)
      onCancel()
      toast({ icon: 'alert', text: isNetworkError(err) ? 'Нет связи. Поездка не удалена.' : 'Не удалось удалить. Попробуйте ещё раз.' })
      return
    }
    setDeleting(false)
    toast({ text: 'Поездка удалена', icon: 'trash' })
    onDeleted(trip.id)
  }

  return (
    <Dialog
      open={open && trip != null}
      title="Удалить поездку?"
      text={trip ? dialogText(trip.city, placeCount) : ''}
      confirmText="Удалить поездку"
      confirmLoadingText="Удаляем…"
      loading={deleting}
      onConfirm={() => void onConfirm()}
      onCancel={onCancel}
    />
  )
}
