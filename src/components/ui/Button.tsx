import type { ComponentProps, ReactNode } from 'react'
import { Icon } from './Icon'
import type { IconName } from './icons'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'neutral' | 'danger' | 'danger-solid'

type Props = ComponentProps<'button'> & {
  variant?: ButtonVariant
  size?: 'md' | 'sm'
  block?: boolean
  icon?: IconName
  /** Показать спиннер и заблокировать кнопку */
  loading?: boolean
  /** Текст во время загрузки, например «Входим…» */
  loadingText?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  block = false,
  icon,
  loading = false,
  loadingText,
  className,
  children,
  type = 'button',
  disabled,
  ...rest
}: Props) {
  const cls = [
    'btn',
    `btn--${variant}`,
    size === 'sm' ? 'btn--sm' : '',
    block ? 'btn--block' : '',
    loading ? 'is-loading' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button type={type} className={cls} disabled={disabled} aria-busy={loading || undefined} {...rest}>
      {loading ? (
        <>
          <Spinner />
          {loadingText ?? children}
        </>
      ) : (
        <>
          {icon && <Icon name={icon} size={20} />}
          {children}
        </>
      )}
    </button>
  )
}
