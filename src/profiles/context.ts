import { createContext } from 'react'
import type { Database } from '../lib/database.types'

export type Profile = Pick<
  Database['public']['Tables']['profiles']['Row'],
  'id' | 'display_name' | 'avatar_path' | 'email' | 'created_at'
>

/** Цвет инициала: первый зарегистрированный — коралл, второй — шалфей (как в макетах). */
export type AvatarTone = 'accent' | 'sage'

export type ProfilesState = {
  status: 'loading' | 'ready' | 'error'
  me: Profile | null
  partner: Profile | null
  toneOf: (id: string | null | undefined) => AvatarTone
  reload: () => void
  /** Профиль по id (автор плана и т.п.); null — нет такого (удалён) */
  byId: (id: string | null | undefined) => Profile | null
  /** Своё изменение (имя, аватар) — сразу на экране, не дожидаясь Realtime */
  applyLocal: (p: Profile) => void
}

export const ProfilesContext = createContext<ProfilesState | null>(null)
