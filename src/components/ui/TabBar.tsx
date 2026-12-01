import { NavLink } from 'react-router'
import { Icon } from './Icon'
import type { IconName } from './icons'

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: '/wishlists', label: 'Вишлисты', icon: 'gift' },
  { to: '/trips', label: 'Поездки', icon: 'plane' },
  { to: '/together', label: 'Вместе', icon: 'heart' },
  { to: '/profile', label: 'Профиль', icon: 'user' },
]

/** Нижний таб-бар: 49 px + safe-area, белый 92% + blur. Активная вкладка — aria-current="page". */
export function TabBar() {
  return (
    <nav className="tabbar" aria-label="Разделы">
      {TABS.map((t) => (
        <NavLink key={t.to} to={t.to} className="tabbar__item">
          <Icon name={t.icon} />
          <span>{t.label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
