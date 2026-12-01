import { ICONS, type IconName } from './icons'

type Props = {
  name: IconName
  /** Размер из дизайн-системы: 16 | 18 | 20 | 28 | 40; по умолчанию 24 */
  size?: 16 | 18 | 20 | 24 | 28 | 40
  className?: string
}

/** Outline-иконка 24×24, stroke 1.75, currentColor. Пути — константы из icons.ts. */
export function Icon({ name, size = 24, className }: Props) {
  const cls = ['icon', size !== 24 ? `icon--${size}` : '', className ?? ''].filter(Boolean).join(' ')
  return (
    <svg
      className={cls}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      dangerouslySetInnerHTML={{ __html: ICONS[name] }}
    />
  )
}
