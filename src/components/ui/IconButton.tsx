import type { ButtonHTMLAttributes } from 'react'
import { Icon } from './Icon'
import type { IconName } from './icons'

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: IconName
  /** Обязательная подпись для VoiceOver */
  label: string
  iconSize?: 20 | 24
  tone?: 'default' | 'tinted' | 'accent'
}

/** Кнопка-иконка 44×44. */
export function IconButton({ icon, label, iconSize = 20, tone = 'default', className, type = 'button', ...rest }: Props) {
  const cls = ['icon-btn', tone !== 'default' ? `icon-btn--${tone}` : '', className ?? ''].filter(Boolean).join(' ')
  return (
    <button type={type} className={cls} aria-label={label} {...rest}>
      <Icon name={icon} size={iconSize} />
    </button>
  )
}
