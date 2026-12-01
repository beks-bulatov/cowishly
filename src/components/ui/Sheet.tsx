import type React from 'react'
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

type Viewport = { top: number; height: number; keyboard: boolean }

/**
 * Видимая область экрана (visual viewport). На iOS клавиатура уменьшает только её, а layout viewport
 * и 100dvh в standalone-PWA могут не меняться (а на новых iOS меняется и innerHeight), поэтому
 * разница innerHeight − visualViewport ненадёжна. Шит (position: fixed) вписываем прямо в visual viewport:
 * top = offsetTop (сдвиг видимой области внутри экрана), height = её высота.
 * Так футер с главной кнопкой всегда над клавиатурой.
 * После закрытия клавиатуры iOS часто оставляет документ прокрученным: возвращаем его в 0,
 * иначе сдвинутым остаётся всё приложение (таб-бар, шапки).
 */
function useVisualViewport(active: boolean): Viewport | null {
  const [vp, setVp] = useState<Viewport | null>(null)
  useEffect(() => {
    const vv = window.visualViewport
    if (!active || !vv) return
    let maxHeight = vv.height
    const update = () => {
      maxHeight = Math.max(maxHeight, vv.height)
      const keyboard = maxHeight - vv.height > 60
      if (!keyboard && (window.scrollY !== 0 || document.documentElement.scrollTop !== 0)) window.scrollTo(0, 0)
      setVp({ top: Math.max(0, Math.round(vv.offsetTop)), height: Math.round(vv.height), keyboard })
    }
    // iOS не всегда присылает resize после закрытия клавиатуры: пересчитываем при потере фокуса с задержкой.
    const timers: number[] = []
    const onFocusOut = () => {
      timers.push(window.setTimeout(update, 100), window.setTimeout(update, 400))
    }
    update()
    vv.addEventListener('resize', update)
    vv.addEventListener('scroll', update)
    window.addEventListener('scroll', update)
    document.addEventListener('focusout', onFocusOut)
    return () => {
      timers.forEach((t) => window.clearTimeout(t))
      vv.removeEventListener('resize', update)
      vv.removeEventListener('scroll', update)
      window.removeEventListener('scroll', update)
      document.removeEventListener('focusout', onFocusOut)
      setVp(null)
    }
  }, [active])
  return vp
}

/** ВРЕМЕННО (BUG-4-06): диагностика размеров экрана на реальном iPhone. Удалить после починки. */
function ViewportDebug({ sheetRef }: { sheetRef: React.RefObject<HTMLElement | null> }) {
  const [text, setText] = useState('')
  useEffect(() => {
    const tick = () => {
      const vv = window.visualViewport
      const el = sheetRef.current
      const r = el?.getBoundingClientRect()
      const f = el?.querySelector('.sheet__footer')?.getBoundingClientRect()
      const probe = document.createElement('div')
      probe.style.cssText = 'position:fixed;top:0;left:0;height:100dvh;width:1px;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden;pointer-events:none'
      document.body.appendChild(probe)
      const cs = getComputedStyle(probe)
      const dvh = probe.getBoundingClientRect().height
      const st = cs.paddingTop, sb = cs.paddingBottom
      probe.remove()
      const n = (x: number | undefined) => (x == null ? '-' : Math.round(x))
      setText(
        `ih ${innerHeight} ch ${document.documentElement.clientHeight} sh ${screen.height} dvh ${n(dvh)} | ` +
          `vv h ${n(vv?.height)} oT ${n(vv?.offsetTop)} pT ${n(vv?.pageTop)} | sY ${n(window.scrollY)} | ` +
          `safe ${st}/${sb} | sheet ${n(r?.top)}-${n(r?.bottom)} foot ${n(f?.top)}-${n(f?.bottom)} | ` +
          `${(navigator as Navigator & { standalone?: boolean }).standalone ? 'PWA' : 'web'}`,
      )
    }
    tick()
    const id = window.setInterval(tick, 700)
    return () => window.clearInterval(id)
  }, [sheetRef])
  return <div style={{ fontSize: 10, lineHeight: '13px', color: '#9A8E85', padding: '0 12px 4px', fontFamily: 'ui-monospace, monospace', wordBreak: 'break-all' }}>{text}</div>
}

/** Bottom sheet по макету: overlay, ручка, «Отмена · Заголовок», скролл тела, футер. */
export function Sheet({ open, title, onClose, children, footer, right, cancelText = 'Отмена', busy = false, auto = false }: Props) {
  const titleId = useId()
  const sheetRef = useRef<HTMLElement>(null)
  const [closing, setClosing] = useState(false)
  const [drag, setDrag] = useState(0)
  const dragStart = useRef<{ y: number; id: number; moved: boolean } | null>(null)
  const vp = useVisualViewport(open)
  const kb = vp?.keyboard ?? false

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

  const cls = ['sheet', auto ? 'sheet--auto' : '', closing ? 'is-closing' : '', drag > 0 ? 'is-dragging' : '', kb ? 'has-keyboard' : '']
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
          ...(vp ? ({ '--vv-top': `${vp.top}px`, '--vv-h': `${vp.height}px` } as React.CSSProperties) : null),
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
        <ViewportDebug sheetRef={sheetRef} />
        <div className="sheet__body">{children}</div>
        {footer && <div className="sheet__footer">{footer}</div>}
      </section>
    </>
  )
}
