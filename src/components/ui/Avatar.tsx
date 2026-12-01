import { useState } from 'react'
import { initial } from '../../lib/format'
import { useSignedUrls } from '../../lib/photos'
import type { AvatarTone } from '../../profiles/context'

type Props = {
  name: string | null | undefined
  size?: 'sm' | 'md' | 'lg'
  tone?: AvatarTone
  /** profiles.avatar_path — фото через signed URL (общий кеш ссылок). Нет фото / не загрузилось — инициал. */
  path?: string | null
}

/** Аватар: фото профиля или инициал на accent-soft / sage-soft. */
export function Avatar({ name, size = 'md', tone = 'accent', path = null }: Props) {
  const urls = useSignedUrls([path])
  const url = path ? (urls[path] ?? null) : null
  // Ссылка, которая не загрузилась (протухла, файл удалён) — показываем инициал.
  const [failed, setFailed] = useState<string | null>(null)
  const showPhoto = url != null && failed !== url

  return (
    <span className={`avatar avatar--${size} ${tone === 'accent' ? 'avatar--b' : 'avatar--a'}`} role="img" aria-label={name ?? 'Аватар'}>
      {showPhoto ? (
        <img className="avatar__img" src={url} alt="" decoding="async" draggable={false} onError={() => setFailed(url)} />
      ) : (
        initial(name)
      )}
    </span>
  )
}
