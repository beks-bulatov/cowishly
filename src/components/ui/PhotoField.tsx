import { useRef, type ChangeEvent } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'

export type PhotoState =
  | { kind: 'none' }
  | { kind: 'existing'; path: string }
  | { kind: 'new'; blob: Blob; previewUrl: string; ext: 'jpg' | 'webp' }

type Props = {
  /** Подпись поля: «Фото» / «Обложка» */
  label?: string
  /** alt превью: «Фото желания», «Обложка поездки» */
  alt?: string
  photo: PhotoState
  /** signed URL для kind=existing */
  existingUrl: string | null
  /** Идёт сжатие выбранного файла */
  processing: boolean
  /** Идёт загрузка в Storage (во время сохранения) */
  uploading: boolean
  disabled?: boolean
  onPick: (file: File) => void
  onRemove: () => void
}

/** Фото в форме (желание, обложка поездки, место): «Добавить фото» → превью с «Заменить» и удалением. */
export function PhotoField({ label = 'Фото', alt = 'Фото', photo, existingUrl, processing, uploading, disabled = false, onPick, onRemove }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  const pick = () => inputRef.current?.click()
  const onChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Сбрасываем, чтобы повторный выбор того же файла снова вызвал change.
    e.target.value = ''
    if (file) onPick(file)
  }

  const src = photo.kind === 'new' ? photo.previewUrl : photo.kind === 'existing' ? existingUrl : null
  const hasPhoto = photo.kind !== 'none'
  const busyText = processing ? 'Сжимаем фото…' : uploading ? 'Загружаем фото…' : null

  return (
    <div className="field">
      <span className="field__label">
        {label}
        <span className="opt"> · необязательно</span>
      </span>
      <input ref={inputRef} className="file-input" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={onChange} />
      {!hasPhoto && !processing ? (
        <button type="button" className="upload" onClick={pick} disabled={disabled}>
          <Icon name="image-plus" />
          Добавить фото
          <small>JPEG, PNG или HEIC, сожмём до 200 КБ</small>
        </button>
      ) : (
        <div className="upload-preview">
          {src ? (
            <img src={src} alt={alt} />
          ) : (
            <div className="photo photo--empty" aria-hidden="true">
              <Icon name="image" />
            </div>
          )}
          {busyText ? (
            <div className="progress" role="status">
              {busyText}
              <div className="progress__bar progress__bar--indeterminate">
                <i />
              </div>
            </div>
          ) : (
            <div className="upload-preview__actions">
              <Button size="sm" onClick={pick} disabled={disabled}>
                <Icon name="camera" size={18} />
                Заменить
              </Button>
              <Button size="sm" onClick={onRemove} disabled={disabled} aria-label="Удалить фото">
                <Icon name="trash" size={18} />
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
