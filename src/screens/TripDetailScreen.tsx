import { useMemo, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { ActionSheet } from '../components/ui/ActionSheet'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Chips, type ChipOption } from '../components/ui/Chips'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Icon } from '../components/ui/Icon'
import { IconButton } from '../components/ui/IconButton'
import { tripStatusOf, type Place, type TripRow } from '../features/trips/api'
import { DeleteTripDialog } from '../features/trips/DeleteTripDialog'
import {
  asPlaceStatus,
  isPlaceCategory,
  PLACE_CATEGORIES,
  PLACE_CATEGORY,
  placesText,
  TRIP_STATUS,
  type PlaceCategory,
} from '../features/trips/labels'
import { ChipsSkeleton, PlaceCard, PlaceSkeleton } from '../features/trips/PlaceCard'
import { PlaceFormSheet } from '../features/trips/PlaceFormSheet'
import type { TripLinkState } from '../features/trips/TripCard'
import { CoverArt } from '../features/trips/TripCover'
import { TripFormSheet } from '../features/trips/TripFormSheet'
import { useTripDetail } from '../features/trips/useTripDetail'
import { formatDateRange } from '../lib/format'
import { useSignedUrls } from '../lib/photos'

type Filter = 'all' | PlaceCategory
type Editing = { place: Place | null; key: number } | null

type HeroProps = {
  /** null — шапка ещё неизвестна (прямой переход по ссылке) или поездки нет */
  trip: TripRow | null
  coverUrl: string | null | undefined
  placeCount: number | null
  onBack: () => void
  onMore?: () => void
}

function Hero({ trip, coverUrl, placeCount, onBack, onMore }: HeroProps) {
  const st = trip ? TRIP_STATUS[tripStatusOf(trip)] : null
  const hasDates = Boolean(trip?.date_from || trip?.date_to)
  return (
    <>
      {/* Кнопки — вне .hero: закреплены относительно .app и не уезжают под статус-бар при прокрутке (см. CSS). */}
      <div className="hero__nav">
        <IconButton icon="chevron-left" iconSize={24} label="Назад к поездкам" onClick={onBack} />
        {onMore && <IconButton icon="more" iconSize={24} label="Действия с поездкой" onClick={onMore} />}
      </div>
      <div className={`hero${trip ? '' : ' hero--empty'}`}>
        {trip && <CoverArt id={trip.id} url={coverUrl} />}
        {trip && st && (
          <div className="hero__text">
            <div className="hero__country">{trip.country}</div>
            <h1 className="hero__city">{trip.city}</h1>
            <div className="hero__meta">
              <Badge kind={st.badge} onImage>
                {st.label}
              </Badge>
              {hasDates && (
                <>
                  <span>{formatDateRange(trip.date_from, trip.date_to)}</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              {placeCount != null && <span>{placesText(placeCount)}</span>}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

/** «В категории «Шопинг» пусто» — тихое пустое состояние фильтра. */
function FilterEmpty({ cat, onReset }: { cat: PlaceCategory; onReset: () => void }) {
  return (
    <EmptyState
      quiet
      icon={PLACE_CATEGORY[cat].icon}
      title={`В категории «${PLACE_CATEGORY[cat].label}» пусто`}
      text="Выберите другую категорию или добавьте место."
      action={
        <Button variant="secondary" size="sm" onClick={onReset}>
          Показать все места
        </Button>
      }
    />
  )
}

/** Экран поездки: обложка, фильтр категорий (#/trips/:id?cat=food), места «Хотим» → «Были». */
export function TripDetailScreen() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const detail = useTripDetail(id)

  const [menuOpen, setMenuOpen] = useState(false)
  const [editingTrip, setEditingTrip] = useState<number | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [editingPlace, setEditingPlace] = useState<Editing>(null)

  const catParam = params.get('cat')
  const filter: Filter = isPlaceCategory(catParam) ? catParam : 'all'

  // Пока грузится — шапка из списка (передана при переходе), если есть.
  const linked = (location.state as TripLinkState | null)?.trip
  const fromList = linked && linked.id === id ? linked : null
  const ready = detail.status === 'ready'
  const trip: TripRow | null = ready ? detail.trip : (detail.trip ?? fromList)
  const placeCount = ready ? detail.places.length : (fromList?.place_count ?? null)

  const urls = useSignedUrls([trip?.cover_path, ...detail.places.map((p) => p.photo_path)])
  const coverUrl = trip?.cover_path ? urls[trip.cover_path] : null

  const counts = useMemo(() => {
    const m: Record<PlaceCategory, number> = { food: 0, view: 0, activity: 0, hotel: 0, shopping: 0 }
    for (const p of detail.places) if (isPlaceCategory(p.category)) m[p.category]++
    return m
  }, [detail.places])
  const visible = useMemo(() => (filter === 'all' ? detail.places : detail.places.filter((p) => p.category === filter)), [detail.places, filter])
  const want = visible.filter((p) => asPlaceStatus(p.status) === 'want')
  const been = visible.filter((p) => asPlaceStatus(p.status) === 'visited')

  const setFilter = (f: Filter) => {
    if (f === filter) return
    setParams(f === 'all' ? {} : { cat: f }, { replace: true, state: location.state })
  }
  const goBack = () => {
    // Пришли из списка — назад по истории (сохранит фильтр списка). Открыли по ссылке — в список.
    if (location.key !== 'default' && window.history.length > 1) navigate(-1)
    else navigate('/trips', { replace: true })
  }
  const openNewPlace = () => setEditingPlace({ place: null, key: Date.now() })
  const openEditPlace = (place: Place) => setEditingPlace({ place, key: Date.now() })

  const chipOptions: ChipOption<Filter>[] = [
    { value: 'all', label: 'Все', count: detail.places.length },
    ...PLACE_CATEGORIES.map((c) => ({ value: c, label: PLACE_CATEGORY[c].label, icon: PLACE_CATEGORY[c].icon, count: counts[c] })),
  ]

  const card = (p: Place) => <PlaceCard key={p.id} place={p} photoUrl={p.photo_path ? urls[p.photo_path] : null} onEdit={openEditPlace} />

  let content
  let showFab = false
  if (detail.status === 'loading')
    content = (
      <>
        <ChipsSkeleton />
        <PlaceSkeleton />
      </>
    )
  else if (detail.status === 'error') content = <ErrorState text="Не получилось загрузить места. Проверьте интернет." onRetry={detail.reload} />
  else if (!detail.trip)
    content = (
      <EmptyState
        quiet
        icon="plane"
        title="Поездка не найдена"
        text="Возможно, её уже удалили."
        action={
          <Button variant="secondary" size="sm" onClick={() => navigate('/trips', { replace: true })}>
            К поездкам
          </Button>
        }
      />
    )
  else if (detail.places.length === 0)
    content = (
      <EmptyState
        icon="pin"
        title="Пока нет мест"
        text={`Добавьте рестораны, виды и отели, которые хотите увидеть в ${detail.trip.city}.`}
        action={
          <Button onClick={openNewPlace}>
            <Icon name="plus" size={20} />
            Добавить место
          </Button>
        }
      />
    )
  else {
    showFab = true
    content = (
      <>
        <Chips className="mt-3" label="Фильтр по категории" options={chipOptions} value={filter} onChange={setFilter} />
        {visible.length === 0 && filter !== 'all' ? (
          <FilterEmpty cat={filter} onReset={() => setFilter('all')} />
        ) : (
          <>
            {want.length > 0 && (
              <section aria-label="Хотим">
                <div className="section-label">
                  Хотим <span className="section-label__count">{want.length}</span>
                </div>
                <div className="list">{want.map(card)}</div>
              </section>
            )}
            {been.length > 0 && (
              <section aria-label="Были">
                <div className="section-label">
                  Были <span className="section-label__count">{been.length}</span>
                </div>
                <div className="list">{been.map(card)}</div>
              </section>
            )}
          </>
        )}
      </>
    )
  }

  const canManage = ready && detail.trip != null && user != null

  return (
    <>
      <Hero trip={trip} coverUrl={coverUrl} placeCount={placeCount} onBack={goBack} onMore={canManage ? () => setMenuOpen(true) : undefined} />
      {content}

      {showFab && (
        <button type="button" className="fab" aria-label="Добавить место" onClick={openNewPlace}>
          <Icon name="plus" />
        </button>
      )}

      {canManage && detail.trip && (
        <>
          <ActionSheet
            open={menuOpen}
            title={`${detail.trip.country} → ${detail.trip.city}`}
            onClose={() => setMenuOpen(false)}
            items={[
              { label: 'Редактировать поездку', icon: 'pencil', onSelect: () => setEditingTrip(Date.now()) },
              { label: 'Удалить поездку', icon: 'trash', danger: true, onSelect: () => setConfirmDelete(true) },
            ]}
          />
          <DeleteTripDialog
            open={confirmDelete}
            uid={user.id}
            trip={detail.trip}
            placeCount={detail.places.length}
            onCancel={() => setConfirmDelete(false)}
            onDeleted={goBack}
          />
        </>
      )}

      {editingTrip != null && detail.trip && user && (
        <TripFormSheet
          key={editingTrip}
          uid={user.id}
          trip={detail.trip}
          placeCount={detail.places.length}
          onClose={() => setEditingTrip(null)}
          onSaved={detail.setTrip}
          onDeleted={goBack}
        />
      )}

      {editingPlace && user && detail.trip && (
        <PlaceFormSheet
          key={editingPlace.key}
          uid={user.id}
          tripId={detail.trip.id}
          place={editingPlace.place}
          defaultCategory={filter === 'all' ? null : filter}
          onClose={() => setEditingPlace(null)}
          onSaved={detail.upsertPlaceLocal}
          onDeleted={detail.removePlaceLocal}
        />
      )}
    </>
  )
}
