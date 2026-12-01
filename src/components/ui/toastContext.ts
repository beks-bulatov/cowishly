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

export const ToastContext = createContext<((t: ToastOptions) => void) | null>(null)
