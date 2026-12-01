import { useCallback, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { DateField } from '../../components/ui/DateField'
import { Icon } from '../../components/ui/Icon'
import { PhotoField } from '../../components/ui/PhotoField'
import { Segment } from '../../components/ui/Segment'
import { Sheet } from '../../components/ui/Sheet'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/useToast'
import { saveErrorText } from '../../lib/errors'
import { removeOwnPhotos } from '../../lib/photos'
import { usePhotoDraft } from '../../lib/usePhotoDraft'
import { createTrip, tripStatusOf, updateTrip, type TripRow } from './api'
import { DeleteTripDialog } from './DeleteTripDialog'
import { TRIP_STATUS, TRIP_STATUSES, type TripStatus } from './labels'
import { validateTrip, type TripFormErrors, type TripFormValues } from './validation'

type Props = {
  uid: string
  /** null — новая поездка */
  trip: TripRow | null
  /** Для текста диалога удаления */
  placeCount?: number
  onClose: () => void
  onSaved: (t: TripRow) => void
  onDeleted?: (id: string) => void
}

const STATUS_OPTIONS = TRIP_STATUSES.map((s) => ({ value: s, label: TRIP_STATUS[s].label }))

function initialValues(t: TripRow | null): TripFormValues {
  return {
    country: t?.country ?? '',
    city: t?.city ?? '',
    status: t ? tripStatusOf(t) : 'dream',
    dateFrom: t?.date_from ?? '',
    dateTo: t?.date_to ?? '',
  }
}

/** Форма поездки в bottom sheet: создание и редактирование (+ удаление). Действие — в шапке. */
export function TripFormSheet({ uid, trip, placeCount = 0, onClose, onSaved, onDeleted }: Props) {
  const toast = useToast()
  const isEdit = trip !== null
  const formId = useId()
  const statusLabelId = useId()
  const datesLabelId = useId()

  const [values, setValues] = useState<TripFormValues>(() => initialValues(trip))
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const photo = usePhotoDraft(trip?.cover_path ?? null)
  const processing = photo.processing

  const countryRef = useRef<HTMLInputElement>(null)
  const cityRef = useRef<HTMLInputElement>(null)

  const { errors: liveErrors } = validateTrip(values)
  const errors: TripFormErrors = submitted ? liveErrors : {}

  const set = <K extends keyof TripFormValues>(key: K, v: TripFormValues[K]) => setValues((s) => ({ ...s, [key]: v }))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving || processing) return
    setSubmitted(true)
    const { errors: errs, data } = validateTrip(values)
    if (!data) {
      if (errs.country) countryRef.current?.focus()
      else if (errs.city) cityRef.current?.focus()
      return
    }

    setSaving(true)
    let uploadedPath: string | null = null
    try {
      const up = await photo.upload(uid, 'trip')
      if (!up.ok) return
      uploadedPath = up.uploaded
      const patch = { ...data, cover_path: up.path }
      const saved = isEdit ? await updateTrip(trip.id, patch) : await createTrip(patch)
      uploadedPath = null // строка сохранена — файл больше не сирота

      // Старую обложку удаляем после успешного сохранения. Чужой файл Storage не даст удалить — игнорируем.
      if (isEdit && trip.cover_path && trip.cover_path !== up.path) void removeOwnPhotos(uid, [trip.cover_path])

      onSaved(saved)
      toast({ text: isEdit ? 'Сохранено' : 'Поездка добавлена' })
      onClose()
    } catch (err) {
      console.error('[Cowishly] save trip:', err)
      toast({ icon: 'alert', text: saveErrorText(err) })
    } finally {
      if (uploadedPath) void removeOwnPhotos(uid, [uploadedPath])
      setSaving(false)
    }
  }

  const closeConfirm = useCallback(() => setConfirmDelete(false), [])

  return (
    <>
      <Sheet
        open
        title={isEdit ? 'Поездка' : 'Новая поездка'}
        onClose={onClose}
        busy={saving}
        right={
          <button type="submit" form={formId} className="text-btn text-btn--bold" disabled={saving || processing} aria-busy={saving || undefined}>
            {saving ? (isEdit ? 'Сохраняем…' : 'Добавляем…') : isEdit ? 'Готово' : 'Добавить'}
          </button>
        }
      >
        <form id={formId} className="form" noValidate onSubmit={(e) => void onSubmit(e)}>
          <TextField
            ref={countryRef}
            label="Страна"
            required
            placeholder="Например, Япония"
            value={values.country}
            onChange={(e) => set('country', e.target.value)}
            error={errors.country}
            autoComplete="off"
            enterKeyHint="next"
          />
          <TextField
            ref={cityRef}
            label="Город"
            required
            placeholder="Например, Токио"
            value={values.city}
            onChange={(e) => set('city', e.target.value)}
            error={errors.city}
            autoComplete="off"
            enterKeyHint="done"
          />
          <div className="field">
            <span className="field__label" id={statusLabelId}>
              Статус
            </span>
            <Segment<TripStatus> variant="form" labelledBy={statusLabelId} value={values.status} onChange={(v) => set('status', v)} options={STATUS_OPTIONS} />
          </div>
          <div className={`field${errors.dates ? ' has-error' : ''}`} role="group" aria-labelledby={datesLabelId}>
            <span className="field__label" id={datesLabelId}>
              Даты<span className="opt"> · необязательно</span>
            </span>
            <div className="field-row">
              <DateField
                label="Дата начала"
                value={values.dateFrom}
                onChange={(v) => set('dateFrom', v)}
                invalid={Boolean(errors.dates)}
                disabled={saving}
              />
              <DateField
                label="Дата окончания"
                value={values.dateTo}
                min={values.dateFrom || undefined}
                onChange={(v) => set('dateTo', v)}
                invalid={Boolean(errors.dates)}
                disabled={saving}
              />
            </div>
            {errors.dates ? (
              <p className="field__error" role="alert">
                <Icon name="alert" />
                {errors.dates}
              </p>
            ) : (
              <p className="field__hint">Начало и конец. Можно оставить пустыми, пока мечтаете</p>
            )}
          </div>
          <PhotoField label="Обложка" alt="Обложка поездки" {...photo.field} disabled={saving || processing} />
          {isEdit && onDeleted && (
            <Button variant="danger" block className="mt-2" disabled={saving} onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={20} />
              Удалить поездку
            </Button>
          )}
        </form>
      </Sheet>

      {isEdit && onDeleted && (
        <DeleteTripDialog
          open={confirmDelete}
          uid={uid}
          trip={trip}
          placeCount={placeCount}
          onCancel={closeConfirm}
          onDeleted={(id) => {
            setConfirmDelete(false)
            onDeleted(id)
          }}
        />
      )}
    </>
  )
}
