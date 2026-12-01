import type { ReactNode } from 'react'
import { Icon } from './Icon'
import type { IconName } from './icons'

type Props = { tone?: 'danger' | 'info'; icon?: IconName; children: ReactNode }

/** Ошибка формы целиком (неверный пароль, регистрация закрыта). */
export function Banner({ tone = 'danger', icon = 'alert', children }: Props) {
  return (
    <div className={`banner banner--${tone}`} role={tone === 'danger' ? 'alert' : 'status'}>
      <Icon name={icon} />
      <span>{children}</span>
    </div>
  )
}
