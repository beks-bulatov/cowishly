import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'
import { ToastContext, ToastDismissContext, type ToastOptions } from './toastContext'

type Current = ToastOptions & { id: number }

/** Тост над таб-баром, 4–5 с. Один за раз: новый заменяет старый. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Current | null>(null)
  const seq = useRef(0)

  const show = useCallback((t: ToastOptions) => {
    const id = ++seq.current
    setToast({ ...t, id })
    return id
  }, [])

  const dismiss = useCallback((id: number) => {
    setToast((cur) => (cur?.id === id ? null : cur))
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.duration ?? 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
      <ToastDismissContext.Provider value={dismiss}>
        {children}
        {toast && (
          <div className="toast" role="status" key={toast.id}>
            <span>
              <Icon name={toast.icon ?? 'check-circle'} />
              {toast.text}
            </span>
            {toast.actionText && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  toast.onAction?.()
                  setToast(null)
                }}
              >
                {toast.actionText}
              </Button>
            )}
          </div>
        )}
      </ToastDismissContext.Provider>
    </ToastContext.Provider>
  )
}
