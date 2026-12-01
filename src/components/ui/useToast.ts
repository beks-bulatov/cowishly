import { useContext } from 'react'
import { ToastContext, type ToastOptions } from './toastContext'

export function useToast(): (t: ToastOptions) => void {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast должен вызываться внутри <ToastProvider>')
  return show
}
