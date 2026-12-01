import { createContext } from 'react'
import type { IconName } from './icons'

export type ToastOptions = {
  text: string
  icon?: IconName
  /** Например «Отменить» */
  actionText?: string
  onAction?: () => void
  /** мс, по умолчанию 4500 */
  duration?: number
}

/** Показать тост; возвращает id (чтобы потом при необходимости скрыть именно его). */
export type ShowToast = (t: ToastOptions) => number
/** Скрыть тост с этим id (если он ещё на экране). */
export type DismissToast = (id: number) => void

export const ToastContext = createContext<ShowToast | null>(null)
export const ToastDismissContext = createContext<DismissToast | null>(null)
