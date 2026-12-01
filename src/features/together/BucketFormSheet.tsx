import { useCallback, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { ChoiceGrid } from '../../components/ui/ChoiceGrid'
import { Dialog } from '../../components/ui/Dialog'
import { Icon } from '../../components/ui/Icon'
import { Segment } from '../../components/ui/Segment'
import { Sheet } from '../../components/ui/Sheet'
import { TextArea } from '../../components/ui/TextArea'
import { TextField } from '../../components/ui/TextField'
import { useToast } from '../../components/ui/useToast'
import { isNetworkError, saveErrorText } from '../../lib/errors'
import { createBucketItem, deleteBucketItem, updateBucketItem, type BucketItem } from './api'
import { asBucketStatus, BUCKET_CATEGORIES, BUCKET_CATEGORY, BUCKET_STATUS, isBucketCategory, type BucketStatus } from './labels'
import { validateBucket, type BucketFormErrors, type BucketFormValues } from './validation'

type Props = {
  /** null — новый план */
  item: BucketItem | null
  onClose: () => void
  onSaved: (b: BucketItem) => void
  onDeleted: (id: string) => void
}

const CATEGORY_OPTIONS = BUCKET_CATEGORIES.map((c) => ({ value: c, label: BUCKET_CATEGORY[c].label, icon: BUCKET_CATEGORY[c].icon }))
const STATUS_OPTIONS: { value: BucketStatus; label: string }[] = [
  { value: 'want', label: BUCKET_STATUS.want },
  { value: 'done', label: BUCKET_STATUS.done },
]

function initialValues(b: BucketItem | null): BucketFormValues {
  return {
    title: b?.title ?? '',
    category: b && isBucketCategory(b.category) ? b.category : null,
    note: b?.note ?? '',
    status: b ? asBucketStatus(b.status) : 'want',
  }
}

/** Форма плана: название, категория (2×2), заметка; при редактировании — статус и удаление. Действие — в шапке. */
export function BucketFormSheet({ item, onClose, onSaved, onDeleted }: Props) {
  const toast = useToast()
  const isEdit = item !== null
  const formId = useId()
  const categoryLabelId = useId()
  const categoryMsgId = useId()
  const statusLabelId = useId()

  const [values, setValues] = useState<BucketFormValues>(() => initialValues(item))
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const titleRef = useRef<HTMLInputElement>(null)
  const noteRef = useRef<HTMLTextAreaElement>(null)
  const categoryRef = useRef<HTMLDivElement>(null)

  const { errors: liveErrors } = validateBucket(values)
  const errors: BucketFormErrors = submitted ? liveErrors : {}
  const busy = saving || deleting

  const set = <K extends keyof BucketFormValues>(key: K, v: BucketFormValues[K]) => setValues((s) => ({ ...s, [key]: v }))

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (busy) return
    setSubmitted(true)
    const { errors: errs, data } = validateBucket(values)
    if (!data) {
      if (errs.title) titleRef.current?.focus()
      else if (errs.category) categoryRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      else if (errs.note) noteRef.current?.focus()
      return
    }
    setSaving(true)
    try {
      const saved = isEdit ? await updateBucketItem(item.id, data) : await createBucketItem(data)
      onSaved(saved)
      toast({ text: isEdit ? 'Сохранено' : 'План добавлен' })
      onClose()
    } catch (err) {
      console.error('[Cowishly] save bucket:', err)
      toast({ icon: 'alert', text: saveErrorText(err) })
    } finally {
      setSaving(false)
    }
  }

  const closeConfirm = useCallback(() => setConfirmDelete(false), [])
  const onDelete = async () => {
    if (!item) return
    setDeleting(true)
    try {
      await deleteBucketItem(item.id)
    } catch (err) {
      console.error('[Cowishly] delete bucket:', err)
      setDeleting(false)
      setConfirmDelete(false)
      toast({ icon: 'alert', text: isNetworkError(err) ? 'Нет связи. План не удалён.' : 'Не удалось удалить. Попробуйте ещё раз.' })
      return
    }
    onDeleted(item.id)
    toast({ text: 'Удалено', icon: 'trash' })
    onClose()
  }

  return (
    <>
      <Sheet
        open
        title={isEdit ? 'План' : 'Новый план'}
        onClose={onClose}
        busy={busy}
        right={
          <button type="submit" form={formId} className="text-btn text-btn--bold" disabled={busy} aria-busy={saving || undefined}>
            {saving ? (isEdit ? 'Сохраняем…' : 'Добавляем…') : isEdit ? 'Готово' : 'Добавить'}
          </button>
        }
      >
        <form id={formId} className="form" noValidate onSubmit={(e) => void onSubmit(e)}>
          <TextField
            ref={titleRef}
            label="Что хотим сделать"
            required
            placeholder="Например, прыжок с парашютом"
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
              layout="rows"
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
          <TextArea
            ref={noteRef}
            label="Заметка"
            optional
            placeholder="Где, когда, что важно не забыть"
            value={values.note}
            onChange={(e) => set('note', e.target.value)}
            error={errors.note}
          />
          {isEdit && (
            <div className="field">
              <span className="field__label" id={statusLabelId}>
                Статус
              </span>
              <Segment<BucketStatus> variant="form" labelledBy={statusLabelId} value={values.status} onChange={(s) => set('status', s)} options={STATUS_OPTIONS} />
            </div>
          )}
          {isEdit && (
            <Button variant="danger" block className="mt-2" disabled={busy} onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" size={20} />
              Удалить план
            </Button>
          )}
        </form>
      </Sheet>

      <Dialog
        open={confirmDelete}
        title="Удалить план?"
        text={`«${item?.title ?? ''}» удалится для вас обоих. Это нельзя отменить.`}
        confirmText="Удалить"
        confirmLoadingText="Удаляем…"
        loading={deleting}
        onConfirm={() => void onDelete()}
        onCancel={closeConfirm}
      />
    </>
  )
}
