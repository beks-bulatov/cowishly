import { useContext } from 'react'
import { ToastContext, ToastDismissContext, type DismissToast, type ShowToast } from './toastContext'

export function useToast(): ShowToast {
  const show = useContext(ToastContext)
  if (!show) throw new Error('useToast должен вызываться внутри <ToastProvider>')
  return show
}

export function useDismissToast(): DismissToast {
  const dismiss = useContext(ToastDismissContext)
  if (!dismiss) throw new Error('useDismissToast должен вызываться внутри <ToastProvider>')
  return dismiss
}
