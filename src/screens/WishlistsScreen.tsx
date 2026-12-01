import { useState } from 'react'
import { EmptyState } from '../components/ui/EmptyState'
import { LargeHeader } from '../components/ui/LargeHeader'
import { Segment } from '../components/ui/Segment'
import { partnerLabel, useProfiles } from '../profiles/useProfiles'

type Whose = 'mine' | 'partner'

// Этап 3: только каркас и пустые состояния. Список, загрузка/ошибка, FAB и форма — Этап 4.
export function WishlistsScreen() {
  const profiles = useProfiles()
  const { me, partner, status } = profiles
  const [whose, setWhose] = useState<Whose>('mine')
  const partnerName = status === 'loading' ? '…' : partnerLabel(profiles)

  return (
    <>
      <LargeHeader title="Вишлисты" />
      <Segment<Whose>
        label="Чей список"
        value={whose}
        onChange={setWhose}
        options={[
          { value: 'mine', label: 'Мой' },
          { value: 'partner', label: partnerName },
        ]}
      />
      {whose === 'mine' ? (
        <EmptyState
          icon="gift"
          title="Здесь пока пусто"
          text={
            partner && me
              ? `Добавьте первое желание — ${partner.display_name} увидит его у себя во вкладке «${me.display_name}».`
              : 'Добавьте первое желание — партнёр увидит его у себя.'
          }
        />
      ) : partner ? (
        <EmptyState
          icon="gift"
          title="Желаний пока нет"
          text={`Когда ${partner.display_name} добавит желания, они сразу отобразятся здесь — обновлять не нужно.`}
        />
      ) : (
        <EmptyState
          icon="user"
          title="Партнёр ещё не с нами"
          text="Когда второй человек зарегистрируется, его желания появятся здесь."
        />
      )}
    </>
  )
}
