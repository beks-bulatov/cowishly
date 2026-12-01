import type { ReactNode } from 'react'
import { Icon } from './Icon'
import type { IconName } from './icons'

type Props = {
  icon: IconName
  title: string
  text: ReactNode
  action?: ReactNode
  /** Тихий вариант для «пусто по фильтру» */
  quiet?: boolean
}

export function EmptyState({ icon, title, text, action, quiet = false }: Props) {
  return (
    <div className="state">
      <div className={`state__art${quiet ? ' state__art--quiet' : ''}`}>
        <Icon name={icon} />
      </div>
      <h2 className="state__title">{title}</h2>
      <p className="state__text">{text}</p>
      {action}
    </div>
  )
}
