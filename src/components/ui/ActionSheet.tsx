import { useEffect, useRef } from 'react'
import { Icon } from './Icon'
import type { IconName } from './icons'

export type ActionSheetItem = { label: string; icon?: IconName; danger?: boolean; onSelect: () => void }

type Props = {
  open: boolean
  title?: string
  items: ActionSheetItem[]
  onClose: () => void
}

/** iOS-меню снизу: группа действий + отдельная «Отмена». Пункт сначала закрывает меню, потом выполняется. */
export function ActionSheet({ open, title, items, onClose }: Props) {
  const firstRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Фокус и Esc — только при открытии: иначе Realtime-ререндер с новой inline-функцией onClose дёргал бы фокус.
  useEffect(() => {
    if (!open) return
    firstRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  if (!open) return null
  return (
    <>
      <div className="scrim scrim--sheet" onClick={onClose} aria-hidden="true" />
      <div className="action-sheet" role="dialog" aria-modal="true" aria-label={title ?? 'Действия'}>
        <div className="action-sheet__group">
          {title && <div className="action-sheet__title">{title}</div>}
          {items.map((it, i) => (
            <button
              key={it.label}
              ref={i === 0 ? firstRef : undefined}
              type="button"
              className={`action-sheet__btn${it.danger ? ' action-sheet__btn--danger' : ''}`}
              onClick={() => {
                onClose()
                it.onSelect()
              }}
            >
              {it.icon && <Icon name={it.icon} size={20} />}
              {it.label}
            </button>
          ))}
        </div>
        <div className="action-sheet__group">
          <button type="button" className="action-sheet__btn action-sheet__btn--cancel" onClick={onClose}>
            Отмена
          </button>
        </div>
      </div>
    </>
  )
}
