import { initial } from '../../lib/format'
import type { AvatarTone } from '../../profiles/context'

type Props = { name: string | null | undefined; size?: 'sm' | 'md' | 'lg'; tone?: AvatarTone }

/** Аватар-инициал. Фото добавится на Этапе 6. */
export function Avatar({ name, size = 'md', tone = 'accent' }: Props) {
  return (
    <span className={`avatar avatar--${size} ${tone === 'accent' ? 'avatar--b' : 'avatar--a'}`} role="img" aria-label={name ?? 'Аватар'}>
      {initial(name)}
    </span>
  )
}
