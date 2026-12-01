import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import { Segment } from '../../components/ui/Segment'
import { Sheet } from '../../components/ui/Sheet'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/useToast'
import { formatDigits } from '../../lib/format'
import { compressImage, ImageDecodeError, ImageTooLargeError } from '../../lib/images'
import { newPhotoPath, removePhotos, uploadPhoto, useSignedUrls } from '../../lib/photos'
import { createWish, deleteWish, isNetworkError, updateWish, type Wish, type WishPriority, type WishStatus } from './api'
import { PhotoField, type PhotoState } from './PhotoField'
import { isDigitsInput, normalizeUrl, validateWish, type WishFormErrors, type WishFormValues } from './validation'

type Props = {
  uid: string
  /** null — новое желание */
  wish: Wish | null
  onClose: () => void
  onSaved: (w: Wish) => void
  onDeleted: (id: string) => void
}

const PRIORITY_OPTIONS: { value: `${WishPriority}`; label: string }[] = [
  { value: '1', label: 'Низкий' },
  { value: '2', label: 'Средний' },
  { value: '3', label: 'Высокий' },
]
const STATUS_OPTIONS: { value: WishStatus; label: string }[] = [
  { value: 'want', label: 'Хочу' },
  { value: 'got', label: 'Получил(а)' },
]

function initialValues(w: Wish | null): WishFormValues {
  return {
    title: w?.title ?? '',
    url: w?.url ?? '',
    price: w?.price_kzt != null ? formatDigits(String(w.price_kzt)) : '',
    priority: (w && w.priority >= 1 && w.priority <= 3 ? w.priority : 2) as WishPriority,
    status: w?.status === 'got' ? 'got' : 'want',
  }
}

function saveErrorText(e: unknown): string {
  if (isNetworkError(e)) return 'Нет связи. Проверьте интернет и попробуйте ещё раз.'
  return 'Не удалось сохранить. Попробуйте ещё раз.'
}

/** Форма желания в bottom sheet: создание и редактирование (+ удаление). */
export function WishFormSheet({ uid, wish, onClose, onSaved, onDeleted }: Props) {
  const toast = useToast()
  const isEdit = wish !== null
  const formId = useId()
  const priorityLabelId = useId()
  const statusLabelId = useId()

  const [values, setValues] = useState<WishFormValues>(() => initialValues(wish))
  const [submitted, setSubmitted] = useState(false)
  const [photo, setPhoto] = useState<PhotoState>(() => (wish?.photo_path ? { kind: 'existing', path: wish.photo_path } : { kind: 'none' }))
  const [processing, setProcessing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const titleRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)
  const priceRef = useRef<HTMLInputElement>(null)
  const priceCaret = useRef<number | null>(null)

  const existingPath = photo.kind === 'existing' ? photo.path : null
  const signed = useSignedUrls([existingPath])
  const existingUrl = existingPath ? (signed[existingPath] ?? null) : null

  // Освобождаем objectURL превью.
  const previewUrl = photo.kind === 'new' ? photo.previewUrl : null
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const { errors: liveErrors } = validateWish(values)
  // Ошибки показываем только после первой попытки сохранить.
  const errors: WishFormErrors = submitted ? liveErrors : {}
  const busy = saving || deleting

  const set = <K extends keyof WishFormValues>(key: K, v: WishFormValues[K]) => setValues((s) => ({ ...s, [key]: v }))

  /* ---------- Цена: «12 500» при вводе, курсор не прыгает ---------- */
  const onPriceChange = (e: ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value
    if (!isDigitsInput(raw) && /[.,]\d/.test(raw)) {
      // Вставили дробное «12 500,5»: оставляем как есть и покажем ошибку при сохранении.
      // Остальной мусор (буквы) просто вырезаем ниже.
      priceCaret.current = null
      set('price', raw)
      return
    }
    const caret = e.target.selectionStart ?? raw.length
    const digitsBefore = raw.slice(0, caret).replace(/\D/g, '').length
    const digits = raw.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 10)
    priceCaret.current = Math.min(digitsBefore, digits.length)
    set('price', formatDigits(digits))
  }
  useLayoutEffect(() => {
    const el = priceRef.current
    const n = priceCaret.current
    if (!el || n == null || document.activeElement !== el) return
    priceCaret.current = null
    let pos = 0
    let seen = 0
    while (pos < el.value.length && seen < n) {
      if (/\d/.test(el.value[pos])) seen++
      pos++
    }
    el.setSelectionRange(pos, pos)
  }, [values.price])

  /* ---------- Фото ---------- */
  const onPick = useCallback(
    async (file: File) => {
      setProcessing(true)
      try {
        const img = await compressImage(file)
        setPhoto({ kind: 'new', blob: img.blob, ext: img.ext, previewUrl: URL.createObjectURL(img.blob) })
      } catch (e) {
        console.error('[Cowishly] compress:', e)
        toast({
          icon: 'alert',
          text:
            e instanceof ImageTooLargeError
              ? 'Фото слишком большое. Выберите другое.'
              : e instanceof ImageDecodeError
                ? 'Не удалось открыть фото. Выберите JPEG, PNG или HEIC.'
                : 'Не удалось обработать фото. Попробуйте ещё раз.',
        })
      } finally {
        setProcessing(false)
      }
    },
    [toast],
  )

  /* ---------- Сохранение ---------- */
  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy || processing) return
    setSubmitted(true)
    // Автоподстановка https:// видна пользователю.
    const normalizedUrl = normalizeUrl(values.url)
    const nextValues = normalizedUrl !== values.url.trim() ? { ...values, url: normalizedUrl } : values
    if (nextValues !== values) setValues(nextValues)

    const { errors: errs, data } = validateWish(nextValues)
    if (!data) {
      const first = errs.title ? titleRef : errs.url ? urlRef : priceRef
      first.current?.focus()
      return
    }

    setSaving(true)
    let uploadedPath: string | null = null
    try {
      let photoPath: string | null = photo.kind === 'existing' ? photo.path : null
      if (photo.kind === 'new') {
        setUploading(true)
        const path = newPhotoPath(uid, 'wishlist', photo.ext)
        try {
          await uploadPhoto(path, photo.blob)
        } catch (err) {
          console.error('[Cowishly] upload:', err)
          toast({ icon: 'alert', text: isNetworkError(err) ? 'Нет связи. Фото не загрузилось.' : 'Не удалось загрузить фото. Попробуйте ещё раз.' })
          return
        } finally {
          setUploading(false)
        }
        uploadedPath = path
        photoPath = path
      }

      const saved = isEdit
        ? await updateWish(wish.id, { ...data, photo_path: photoPath, priority: nextValues.priority, status: nextValues.status })
        : await createWish({ ...data, photo_path: photoPath, priority: nextValues.priority })
      uploadedPath = null // строка сохранена — файл больше не сирота

      // Старое фото удаляем только после успешного сохранения строки. Ошибку игнорируем.
      if (isEdit && wish.photo_path && wish.photo_path !== photoPath) void removePhotos([wish.photo_path])

      onSaved(saved)
      toast({ text: isEdit ? 'Сохранено' : 'Желание добавлено' })
      onClose()
    } catch (err) {
      console.error('[Cowishly] save wish:', err)
      toast({ icon: 'alert', text: saveErrorText(err) })
    } finally {
      // Строка не сохранилась — убираем только что загруженный файл.
      if (uploadedPath) void removePhotos([uploadedPath])
      setSaving(false)
    }
  }

  /* ---------- Удаление ---------- */
  const closeConfirm = useCallback(() => setConfirmDelete(false), [])
  const onDelete = async () => {
    if (!wish) return
    setDeleting(true)
    try {
      await deleteWish(wish.id)
    } catch (err) {
      console.error('[Cowishly] delete wish:', err)
      setDeleting(false)
      setConfirmDelete(false)
      toast({ icon: 'alert', text: isNetworkError(err) ? 'Нет связи. Желание не удалено.' : 'Не удалось удалить. Попробуйте ещё раз.' })
      return
    }
    // Файл фото — после удаления строки; ошибку удаления файла игнорируем.
    if (wish.photo_path) void removePhotos([wish.photo_path])
    onDeleted(wish.id)
    toast({ text: 'Удалено', icon: 'trash' })
    onClose()
  }

  return (
    <>
      <Sheet
        open
        title={isEdit ? 'Желание' : 'Новое желание'}
        onClose={onClose}
        busy={busy}
        right={
          <button
            type="submit"
            form={formId}
            className="text-btn text-btn--bold"
            disabled={busy || processing || deleting}
          >
            {isEdit ? 'Готово' : 'Добавить'}
          </button>
        }
        footer={
          <Button
            type="submit"
            form={formId}
            block
            loading={saving}
            loadingText={isEdit ? 'Сохраняем…' : 'Добавляем…'}
            disabled={processing || deleting}
          >
            {isEdit ? 'Сохранить' : 'Добавить'}
          </Button>
        }
      >
        <form id={formId} className="form" noValidate onSubmit={(e) => void onSubmit(e)}>
          <PhotoField
            photo={photo}
            existingUrl={existingUrl}
            processing={processing}
            uploading={uploading}
            disabled={busy || processing}
            onPick={(f) => void onPick(f)}
            onRemove={() => setPhoto({ kind: 'none' })}
          />
          <TextField
            ref={titleRef}
            label="Название"
            required
            placeholder="Например, AirPods Pro 2"
            value={values.title}
            onChange={(e) => set('title', e.target.value)}
            error={errors.title}
            autoComplete="off"
            enterKeyHint="next"
          />
          <TextField
            ref={urlRef}
            label="Ссылка"
            optional
            type="url"
            inputMode="url"
            placeholder="https://"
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
          <TextField
            ref={priceRef}
            label="Цена"
            optional
            inputMode="numeric"
            placeholder="0"
            suffix="₸"
            autoComplete="off"
            value={values.price}
            onChange={onPriceChange}
            error={errors.price}
            enterKeyHint="done"
          />
          <div className="field">
            <span className="field__label" id={priorityLabelId}>
              Приоритет
            </span>
            <Segment
              variant="form"
              labelledBy={priorityLabelId}
              value={String(values.priority) as `${WishPriority}`}
              onChange={(v) => set('priority', Number(v) as WishPriority)}
              options={PRIORITY_OPTIONS}
            />
          </div>
          {isEdit && (
            <div className="field">
              <span className="field__label" id={statusLabelId}>
                Статус
              </span>
              <Segment variant="form" labelledBy={statusLabelId} value={values.status} onChange={(v) => set('status', v)} options={STATUS_OPTIONS} />
            </div>
          )}
          {isEdit && (
            <Button variant="danger" block className="mt-2" disabled={busy} onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={20} />
              Удалить желание
            </Button>
          )}
        </form>
      </Sheet>

      {/* Диалог — соседом шита, а не внутри: иначе скрим и позиционирование ограничены шитом. */}
      <Dialog
        open={confirmDelete}
        title="Удалить желание?"
        text={`«${wish?.title ?? ''}» исчезнет из вашего списка. Это действие нельзя отменить.`}
        confirmText="Удалить"
        confirmLoadingText="Удаляем…"
        loading={deleting}
        onConfirm={() => void onDelete()}
        onCancel={closeConfirm}
      />
    </>
  )
}
