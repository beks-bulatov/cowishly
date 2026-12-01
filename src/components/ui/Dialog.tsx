import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'
import type { IconName } from './icons'

type Props = {
  open: boolean
  icon?: IconName
  title: string
  text: ReactNode
  confirmText: string
  confirmLoadingText?: string
  cancelText?: string
  loading?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Диалог подтверждения (удаление, выход): по центру, 320 px, кнопки столбиком. */
export function Dialog({
  open,
  icon = 'trash',
  title,
  text,
  confirmText,
  confirmLoadingText,
  cancelText = 'Отмена',
  loading = false,
  onConfirm,
  onCancel,
}: Props) {
  const titleId = useId()
  const textId = useId()
  const cancelRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    cancelRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, loading, onCancel])

  if (!open) return null
  return (
    <>
      <div className="scrim scrim--dialog" onClick={loading ? undefined : onCancel} aria-hidden="true" />
      <div className="dialog-wrap">
        <div className="dialog" role="alertdialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={textId}>
          <div className="dialog__icon">
            <Icon name={icon} size={28} />
          </div>
          <h2 className="dialog__title" id={titleId}>
            {title}
          </h2>
          <p className="dialog__text" id={textId}>
            {text}
          </p>
          <div className="dialog__actions">
            <Button variant="danger-solid" block loading={loading} loadingText={confirmLoadingText} onClick={onConfirm}>
              {confirmText}
            </Button>
            <Button ref={cancelRef} variant="neutral" block disabled={loading} onClick={onCancel}>
              {cancelText}
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
