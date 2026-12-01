import { Link } from 'react-router'
import { Badge } from '../../components/ui/Badge'
import { Icon } from '../../components/ui/Icon'
import { Skeleton } from '../../components/ui/Skeleton'
import { formatDateRange } from '../../lib/format'
import { tripStatusOf, type Trip } from './api'
import { placesText, TRIP_STATUS } from './labels'
import { CoverArt } from './TripCover'

/** Состояние навигации список → деталь: шапка поездки видна сразу, пока грузятся места. */
export type TripLinkState = { trip?: Trip }

export function TripCard({ trip, coverUrl }: { trip: Trip; coverUrl: string | null | undefined }) {
  const st = TRIP_STATUS[tripStatusOf(trip)]
  const state: TripLinkState = { trip }
  return (
    <Link className="card trip" to={`/trips/${trip.id}`} state={state}>
      <div className="trip__cover">
        <CoverArt id={trip.id} url={coverUrl} />
        <Badge kind={st.badge} onImage>
          {st.label}
        </Badge>
      </div>
      <div className="trip__body">
        <div className="trip__text">
          <h3 className="trip__title">
            <span className="trip__country">{trip.country} →</span> {trip.city}
          </h3>
          <div className="trip__meta">
            <span>
              <Icon name="calendar" />
              {formatDateRange(trip.date_from, trip.date_to)}
            </span>
            <span>
              <Icon name="pin" />
              {placesText(trip.place_count)}
            </span>
          </div>
        </div>
        <Icon name="chevron-right" size={20} className="trip__chev" />
      </div>
    </Link>
  )
}

export function TripSkeleton() {
  return (
    <div className="list mt-4" aria-busy="true" aria-label="Загрузка">
      {[1, 2, 3].map((i) => (
        <div key={i} className="card trip">
          <Skeleton height={148} radius={0} />
          <div className="trip__body">
            <div className="trip__text sk-stack">
              <Skeleton className="sk-line" width="62%" height={16} />
              <Skeleton className="sk-line" width="44%" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
