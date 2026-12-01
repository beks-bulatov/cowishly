import { useContext } from 'react'
import { ProfilesContext, type ProfilesState } from './context'

/** { me, partner } — профили из public.profiles. partner = null, пока второй не зарегистрировался. */
export function useProfiles(): ProfilesState {
  const ctx = useContext(ProfilesContext)
  if (!ctx) throw new Error('useProfiles должен вызываться внутри <ProfilesProvider>')
  return ctx
}

/** Имя партнёра для подписей («Мой / Анель»). Пока партнёра нет — «Партнёр». */
export function partnerLabel(state: Pick<ProfilesState, 'partner'>): string {
  return state.partner?.display_name ?? 'Партнёр'
}
