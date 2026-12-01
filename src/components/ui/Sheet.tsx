import { useCallback, useEffect, useId, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'

type Props = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
  /** Закреплённый футер с главной кнопкой (над safe-area и над клавиатурой) */
  footer?: ReactNode
  /** Элемент справа в шапке */
  right?: ReactNode
  cancelText?: string
  /** Идёт сохранение: закрыть нельзя ни «Отменой», ни свайпом, ни тапом мимо */
  busy?: boolean
  /** По высоте контента (короткие формы) */
  auto?: boolean
}

const CLOSE_MS = 220
const SWIPE_CLOSE_PX = 110

/**
 * Высота экранной клавиатуры iOS. В standalone-PWA 100dvh не уменьшается при открытии клавиатуры,
 * поэтому поднимаем шит на (низ layout viewport − низ visual viewport).
 */
function useKeyboardInset(active: boolean): number {
  const [inset, setInset] = useState(0)
  useEffect(() => {
    const vv = window.visualViewport
    if (!active || !vv) return
    const update = () => {
      const bottom = window.innerHeight - (vv.height + vv.offsetTop)
      setInset(bottom > 60 ? Math.round(bottom) : 0)
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    return () => {
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      setInset(0)
    }
  }, [active])
  return inset
}

/** Bottom sheet по макету: overlay, ручка, «Отмена · Заголовок», скролл тела, футер. */
export function Sheet({ open, title, onClose, children, footer, right, cancelText = 'Отмена', busy = false, auto = false }: Props) {
  const titleId = useId()
  const sheetRef = useRef<HTMLElement>(null)
  const [closing, setClosing] = useState(false)
  const [drag, setDrag] = useState(0)
  const dragStart = useRef<{ y: number; id: number; moved: boolean } | null>(null)
  const kb = useKeyboardInset(open)

  const requestClose = useCallback(() => {
    if (busy || closing) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      onClose()
      return
    }
    setClosing(true)
    window.setTimeout(() => {
      setClosing(false)
      setDrag(0)
      onClose()
    }, CLOSE_MS)
  }, [busy, closing, onClose])

  useEffect(() => {
    if (!open) return
    sheetRef.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !document.querySelector('.dialog')) requestClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, requestClose])

  // Свайп вниз за ручку/шапку.
  const onPointerDown = (e: ReactPointerEvent) => {
    if (busy || (e.pointerType === 'mouse' && e.button !== 0)) return
    dragStart.current = { y: e.clientY, id: e.pointerId, moved: false }
  }
  const onPointerMove = (e: ReactPointerEvent) => {
    const s = dragStart.current
    if (!s || s.id !== e.pointerId) return
    const dy = e.clientY - s.y
    if (!s.moved && dy > 6) {
      s.moved = true
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    }
    if (s.moved) setDrag(Math.max(0, dy))
  }
  const onPointerUp = (e: ReactPointerEvent) => {
    const s = dragStart.current
    dragStart.current = null
    if (!s || s.id !== e.pointerId || !s.moved) return
    if (e.clientY - s.y > SWIPE_CLOSE_PX) requestClose()
    else setDrag(0)
  }

  if (!open) return null

  const cls = ['sheet', auto ? 'sheet--auto' : '', closing ? 'is-closing' : '', drag > 0 ? 'is-dragging' : '', kb > 0 ? 'has-keyboard' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <div className={`scrim scrim--sheet${closing ? ' is-closing' : ''}`} onClick={requestClose} aria-hidden="true" />
      <section
        ref={sheetRef}
        className={cls}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        style={{
          bottom: kb || undefined,
          transform: drag > 0 && !closing ? `translateY(${drag}px)` : undefined,
        }}
      >
        <div
          className="sheet__drag"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="sheet__grabber" aria-hidden="true" />
          <div className="sheet__header">
            <button type="button" className="text-btn" onClick={requestClose} disabled={busy}>
              {cancelText}
            </button>
            <h2 className="sheet__title" id={titleId}>
              {title}
            </h2>
            {right ?? <span />}
          </div>
        </div>
        <div className="sheet__body">{children}</div>
        {footer && <div className="sheet__footer">{footer}</div>}
      </section>
    </>
  )
}
