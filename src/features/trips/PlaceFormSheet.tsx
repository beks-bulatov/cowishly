import { useCallback, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { ChoiceGrid } from '../../components/ui/ChoiceGrid'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import { PhotoField } from '../../components/ui/PhotoField'
import { Segment } from '../../components/ui/Segment'
import { Sheet } from '../../components/ui/Sheet'
import { StarInput } from '../../components/ui/Stars'
import { TextArea } from '../../components/ui/TextArea'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/useToast'
import { isNetworkError, saveErrorText } from '../../lib/errors'
import { removeOwnPhotos } from '../../lib/photos'
import { normalizeUrl } from '../../lib/url'
import { usePhotoDraft } from '../../lib/usePhotoDraft'
import { createPlace, deletePlace, updatePlace, type Place } from './api'
import { asPlaceStatus, isPlaceCategory, PLACE_CATEGORIES, PLACE_CATEGORY, PLACE_STATUS, type PlaceCategory, type PlaceStatus } from './labels'
import { validatePlace, type PlaceFormErrors, type PlaceFormValues } from './validation'

type Props = {
  uid: string
  tripId: string
  /** null — новое место */
  place: Place | null
  /** Категория по умолчанию для нового места (выбранный фильтр) */
  defaultCategory?: PlaceCategory | null
  onClose: () => void
  onSaved: (p: Place) => void
  onDeleted: (id: string) => void
}

const CATEGORY_OPTIONS = PLACE_CATEGORIES.map((c) => ({ value: c, label: PLACE_CATEGORY[c].label, icon: PLACE_CATEGORY[c].icon }))
const STATUS_OPTIONS: { value: PlaceStatus; label: string }[] = [
  { value: 'want', label: PLACE_STATUS.want.label },
  { value: 'visited', label: PLACE_STATUS.visited.label },
]

function initialValues(p: Place | null, defaultCategory: PlaceCategory | null): PlaceFormValues {
  const status = p ? asPlaceStatus(p.status) : 'want'
  return {
    title: p?.title ?? '',
    category: p ? (isPlaceCategory(p.category) ? p.category : null) : defaultCategory,
    status,
    rating: status === 'visited' ? (p?.rating ?? null) : null,
    url: p?.url ?? '',
    note: p?.note ?? '',
  }
}

/** Форма места: название, категория, статус, оценка (только «Были»), ссылка, заметка, фото. */
export function PlaceFormSheet({ uid, tripId, place, defaultCategory = null, onClose, onSaved, onDeleted }: Props) {
  const toast = useToast()
  const isEdit = place !== null
  const formId = useId()
  const categoryLabelId = useId()
  const categoryMsgId = useId()
  const statusLabelId = useId()
  const ratingLabelId = useId()
  const ratingHintId = useId()

  const [values, setValues] = useState<PlaceFormValues>(() => initialValues(place, defaultCategory))
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const photo = usePhotoDraft(place?.photo_path ?? null)
  const processing = photo.processing

  const titleRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const categoryRef = useRef<HTMLDivElement>(null)

  const { errors: liveErrors } = validatePlace(values)
  const errors: PlaceFormErrors = submitted ? liveErrors : {}
  const busy = saving || deleting
  const visited = values.status === 'visited'

  const set = <K extends keyof PlaceFormValues>(key: K, v: PlaceFormValues[K]) => setValues((s) => ({ ...s, [key]: v }))
  // «Хотим» — оценка сбрасывается (в БД её и так обнулит триггер).
  const setStatus = (s: PlaceStatus) => setValues((v) => ({ ...v, status: s, rating: s === 'visited' ? v.rating : null }))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || processing) return
    setSubmitted(true)
    const normalizedUrl = normalizeUrl(values.url)
    const nextValues = normalizedUrl !== values.url.trim() ? { ...values, url: normalizedUrl } : values
    if (nextValues !== values) setValues(nextValues)

    const { errors: errs, data } = validatePlace(nextValues)
    if (!data) {
      if (errs.title) titleRef.current?.focus()
      else if (errs.category) categoryRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      else if (errs.url) urlRef.current?.focus()
      else if (errs.note) noteRef.current?.focus()
      return
    }

    setSaving(true)
    let uploadedPath: string | null = null
    try {
      const up = await photo.upload(uid, 'place')
      if (!up.ok) return
      uploadedPath = up.uploaded
      const patch = { ...data, photo_path: up.path }
      const saved = isEdit ? await updatePlace(place.id, patch) : await createPlace({ ...patch, trip_id: tripId })
      uploadedPath = null

      if (isEdit && place.photo_path && place.photo_path !== up.path) void removeOwnPhotos(uid, [place.photo_path])

      onSaved(saved)
      toast({ text: isEdit ? 'Сохранено' : 'Место добавлено' })
      onClose()
    } catch (err) {
      console.error('[Cowishly] save place:', err)
      toast({ icon: 'alert', text: saveErrorText(err) })
    } finally {
      if (uploadedPath) void removeOwnPhotos(uid, [uploadedPath])
      setSaving(false)
    }
  }

  const closeConfirm = useCallback(() => setConfirmDelete(false), [])
  const onDelete = async () => {
    if (!place) return
    setDeleting(true)
    try {
      await deletePlace(place.id)
    } catch (err) {
      console.error('[Cowishly] delete place:', err)
      setDeleting(false)
      setConfirmDelete(false)
      toast({ icon: 'alert', text: isNetworkError(err) ? 'Нет связи. Место не удалено.' : 'Не удалось удалить. Попробуйте ещё раз.' })
      return
    }
    void removeOwnPhotos(uid, [place.photo_path])
    onDeleted(place.id)
    toast({ text: 'Удалено', icon: 'trash' })
    onClose()
  }

  return (
    <>
      <Sheet
        open
        title={isEdit ? 'Место' : 'Новое место'}
        onClose={onClose}
        busy={busy}
        right={
          <button type="submit" form={formId} className="text-btn text-btn--bold" disabled={busy || processing} aria-busy={saving || undefined}>
            {saving ? (isEdit ? 'Сохраняем…' : 'Добавляем…') : isEdit ? 'Готово' : 'Добавить'}
          </button>
        }
      >
        <form id={formId} className="form" noValidate onSubmit={(e) => void onSubmit(e)}>
          <TextField
            ref={titleRef}
            label="Название"
            required
            placeholder="Например, Кок-Тобе"
            value={values.title}
            onChange={(e) => set('title', e.target.value)}
            error={errors.title}
            autoComplete="off"
            enterKeyHint="done"
          />
          <div className={`field${errors.category ? ' has-error' : ''}`} ref={categoryRef}>
            <span className="field__label" id={categoryLabelId}>
              Категория<span className="req"> *</span>
            </span>
            <ChoiceGrid
              options={CATEGORY_OPTIONS}
              value={values.category}
              onChange={(c) => set('category', c)}
              labelledBy={categoryLabelId}
              describedBy={errors.category ? categoryMsgId : undefined}
              invalid={Boolean(errors.category)}
            />
            {errors.category && (
              <p className="field__error" id={categoryMsgId}>
                <Icon name="alert" />
                {errors.category}
              </p>
            )}
          </div>
          <div className="field">
            <span className="field__label" id={statusLabelId}>
              Статус
            </span>
            <Segment<PlaceStatus> variant="form" labelledBy={statusLabelId} value={values.status} onChange={setStatus} options={STATUS_OPTIONS} />
          </div>
          <div className="field">
            <span className="field__label" id={ratingLabelId}>
              Оценка
            </span>
            <StarInput
              value={visited ? values.rating : null}
              onChange={(r) => set('rating', r)}
              disabled={!visited}
              labelledBy={ratingLabelId}
              describedBy={visited ? undefined : ratingHintId}
            />
            {!visited && (
              <p className="field__hint" id={ratingHintId}>
                Оценку можно поставить, когда отметите «Были»
              </p>
            )}
          </div>
          <TextField
            ref={urlRef}
            label="Ссылка на карту"
            optional
            type="url"
            inputMode="url"
            placeholder="Ссылка из 2GIS или Google Maps"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            autoComplete="off"
            value={values.url}
            onChange={(e) => set('url', e.target.value)}
            onBlur={() => {
              const n = normalizeUrl(values.url)
              if (n !== values.url) set('url', n)
            }}
            error={errors.url}
          />
          <TextArea
            ref={noteRef}
            label="Заметка"
            optional
            placeholder="Что заказать, когда идти, с кем"
            value={values.note}
            onChange={(e) => set('note', e.target.value)}
            error={errors.note}
          />
          <PhotoField alt="Фото места" {...photo.field} disabled={busy || processing} />
          {isEdit && (
            <Button variant="danger" block className="mt-2" disabled={busy} onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={20} />
              Удалить место
            </Button>
          )}
        </form>
      </Sheet>

      <Dialog
        open={confirmDelete}
        title="Удалить место?"
        text={`«${place?.title ?? ''}» удалится для вас обоих. Это нельзя отменить.`}
        confirmText="Удалить"
        confirmLoadingText="Удаляем…"
        loading={deleting}
        onConfirm={() => void onDelete()}
        onCancel={closeConfirm}
      />
    </>
  )
}
