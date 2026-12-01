import { useSearchParams } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { ErrorState } from '../components/ui/ErrorState'
import { LargeHeader } from '../components/ui/LargeHeader'
import { Segment } from '../components/ui/Segment'
import { MyWishlist } from '../features/wishlist/MyWishlist'
import { PartnerWishlist } from '../features/wishlist/PartnerWishlist'
import { WishSkeleton } from '../features/wishlist/WishCard'
import { partnerLabel, useProfiles } from '../profiles/useProfiles'

type Whose = 'mine' | 'partner'

/** Вишлисты: «Мой / {партнёр}». Выбор хранится в адресе: #/wishlists?who=partner. */
export function WishlistsScreen() {
  const { user } = useAuth()
  const profiles = useProfiles()
  const { me, partner, status } = profiles
  const [params, setParams] = useSearchParams()

  const wantsPartner = params.get('who') === 'partner'
  const noPartner = status === 'ready' && !partner
  const whose: Whose = wantsPartner && !noPartner ? 'partner' : 'mine'

  const select = (v: Whose) => {
    if (v === whose) return
    setParams(v === 'partner' ? { who: 'partner' } : {}, { replace: true })
  }

  const partnerName = status === 'loading' ? '…' : partnerLabel(profiles)

  let content
  if (whose === 'mine') {
    content = user ? <MyWishlist uid={user.id} myName={me?.display_name ?? null} partnerName={partner?.display_name ?? null} /> : null
  } else if (status === 'loading') {
    content = <WishSkeleton />
  } else if (status === 'error' || !partner) {
    content = <ErrorState onRetry={profiles.reload} />
  } else {
    // key: при смене партнёра (теоретически) — новая подписка и новый набор броней.
    content = <PartnerWishlist key={partner.id} partnerId={partner.id} partnerName={partner.display_name} />
  }

  return (
    <>
      <LargeHeader title="Вишлисты" />
      <Segment<Whose>
        label="Чей список"
        value={whose}
        onChange={select}
        options={[
          { value: 'mine', label: 'Мой' },
          { value: 'partner', label: partnerName, disabled: noPartner },
        ]}
      />
      {noPartner && <p className="segment-hint">Партнёр ещё не зарегистрировался</p>}
      {content}
    </>
  )
}
