import { EmptyState } from '../components/ui/EmptyState'
import { LargeHeader } from '../components/ui/LargeHeader'
import { useProfiles } from '../profiles/useProfiles'

// Этап 3: каркас. Сегмент «Хотим / Сделали», список, FAB и форма — Этап 6.
export function TogetherScreen() {
  const { me, partner } = useProfiles()
  const sub = me && partner ? `Общие планы — ${me.display_name} и ${partner.display_name}` : 'Общие планы на двоих'
  return (
    <>
      <LargeHeader title="Вместе" sub={sub} />
      <EmptyState
        icon="heart"
        title="Общих планов пока нет"
        text="Ресторан, фильм или приключение — начните с чего-нибудь одного."
      />
    </>
  )
}
