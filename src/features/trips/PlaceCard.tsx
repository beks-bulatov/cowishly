import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Skeleton } from '../../components/ui/Skeleton'
import { Stars } from '../../components/ui/Stars'
import type { Place } from './api'
import { asPlaceStatus, isPlaceCategory, PLACE_CATEGORY, PLACE_STATUS } from './labels'
import { mapLink } from './mapLink'

type Props = { place: Place; photoUrl: string | null | undefined; onEdit: (p: Place) => void }

/** Карточка места: фото 64, название, категория · бейдж · звёзды (только «Были»), заметка, пилюля ссылки. */
export function PlaceCard({ place, photoUrl, onEdit }: Props) {
  const status = asPlaceStatus(place.status)
  const st = PLACE_STATUS[status]
  const cat = isPlaceCategory(place.category) ? PLACE_CATEGORY[place.category] : null
  const link = mapLink(place.url)

  return (
    <article className="card place">
      <div className={`photo place__photo${photoUrl ? '' : ' photo--empty'}`} role="img" aria-label={photoUrl ? 'Фото' : 'Без фото'}>
        {photoUrl ? <img className="photo__img" src={photoUrl} alt="" loading="lazy" decoding="async" /> : <Icon name={cat?.icon ?? 'image'} />}
      </div>
      <div className="place__body">
        <div className="place__top">
          <h3 className="place__title">{place.title}</h3>
          {link && (
            <a className="map-link" href={link.href} target="_blank" rel="noopener noreferrer" aria-label={`Открыть в ${link.label}`}>
              <span className="map-link__in">
                {link.label}
                <Icon name="external" />
              </span>
            </a>
          )}
        </div>
        <div className="place__meta">
          {cat && (
            <>
              <span className="cat">
                <Icon name={cat.icon} />
                {cat.label}
              </span>
              <span className="dot-sep" aria-hidden="true">
                ·
              </span>
            </>
          )}
          <Badge kind={st.badge}>{st.label}</Badge>
          {status === 'visited' && place.rating != null && <Stars value={place.rating} />}
        </div>
        {place.note && <p className="place__note">{place.note}</p>}
      </div>
      <button type="button" className="card-hit" aria-label={`Изменить «${place.title}»`} onClick={() => onEdit(place)} />
    </article>
  )
}

export function PlaceSkeleton() {
  return (
    <div className="list mt-6" aria-busy="true" aria-label="Загрузка">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="card place">
          <Skeleton width={64} height={64} radius={12} />
          <div className="place__body sk-stack">
            <Skeleton className="sk-line" width="70%" height={16} />
            <Skeleton className="sk-line" width="50%" />
            <Skeleton className="sk-line" width="90%" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ChipsSkeleton() {
  return (
    <div className="chips mt-3" aria-hidden="true">
      {[56, 70, 64, 110, 80].map((w, i) => (
        <span key={i} className="chip">
          <Skeleton width={w} height={36} radius={999} />
        </span>
      ))}
    </div>
  )
}
