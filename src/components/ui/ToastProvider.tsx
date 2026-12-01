import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Button } from './Button'
import { Icon } from './Icon'
import { ToastContext, type ToastOptions } from './toastContext'

type Current = ToastOptions & { id: number }

/** Тост над таб-баром, 4–5 с. Один за раз: новый заменяет старый. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Current | null>(null)

  const show = useCallback((t: ToastOptions) => setToast({ ...t, id: Date.now() }), [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.duration ?? 4500)
    return () => window.clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext.Provider value={show}>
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
    </ToastContext.Provider>
  )
}
