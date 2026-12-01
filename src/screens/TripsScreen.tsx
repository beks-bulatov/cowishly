import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useAuth } from '../auth/useAuth'
import { Button } from '../components/ui/Button'
import { Chips, type ChipOption } from '../components/ui/Chips'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Icon } from '../components/ui/Icon'
import { LargeHeader } from '../components/ui/LargeHeader'
import { tripStatusOf } from '../features/trips/api'
import { TRIP_GROUP_ORDER, TRIP_STATUS, TRIP_STATUSES, type TripStatus } from '../features/trips/labels'
import { TripCard, TripSkeleton } from '../features/trips/TripCard'
import { TripFormSheet } from '../features/trips/TripFormSheet'
import { useTrips } from '../features/trips/useTrips'
import { useSignedUrls } from '../lib/photos'

type Filter = 'all' | TripStatus

function asFilter(v: string | null): Filter {
  return v === 'dream' || v === 'plan' || v === 'visited' ? v : 'all'
}

/** Поездки: фильтр по статусу (в адресе: #/trips?status=dream), группы «Планируем → Мечтаем → Были». */
export function TripsScreen() {
  const { user } = useAuth()
  const { status, trips, reload, upsertLocal } = useTrips()
  const [params, setParams] = useSearchParams()
  const filter = asFilter(params.get('status'))
  const [creating, setCreating] = useState<number | null>(null)

  const urls = useSignedUrls(trips.map((t) => t.cover_path))
  const byStatus = useMemo(() => {
    const m: Record<TripStatus, typeof trips> = { dream: [], plan: [], visited: [] }
    for (const t of trips) m[tripStatusOf(t)].push(t)
    return m
  }, [trips])

  const setFilter = (f: Filter) => {
    if (f === filter) return
    setParams(f === 'all' ? {} : { status: f }, { replace: true })
  }

  const chipOptions: ChipOption<Filter>[] = [
    { value: 'all', label: 'Все', count: status === 'ready' ? trips.length : undefined },
    ...TRIP_STATUSES.map((s) => ({ value: s, label: TRIP_STATUS[s].label, count: status === 'ready' ? byStatus[s].length : undefined })),
  ]
  const openNew = () => setCreating(Date.now())
  const card = (t: (typeof trips)[number]) => <TripCard key={t.id} trip={t} coverUrl={t.cover_path ? urls[t.cover_path] : null} />

  let content
  if (status === 'loading') content = <TripSkeleton />
  else if (status === 'error') content = <ErrorState onRetry={reload} />
  else if (trips.length === 0)
    content = (
      <EmptyState
        icon="globe"
        title="Куда поедем?"
        text="Добавьте страну и город — даже если это пока только мечта."
        action={
          <Button onClick={openNew}>
            <Icon name="plus" size={20} />
            Добавить поездку
          </Button>
        }
      />
    )
  else if (filter !== 'all' && byStatus[filter].length === 0)
    content = (
      <EmptyState
        quiet
        icon="plane"
        title={`«${TRIP_STATUS[filter].label}» — пока пусто`}
        text="Выберите другой статус или добавьте поездку."
        action={
          <Button variant="secondary" size="sm" onClick={() => setFilter('all')}>
            Показать все
          </Button>
        }
      />
    )
  else if (filter !== 'all') content = <div className="list mt-2">{byStatus[filter].map(card)}</div>
  else
    content = TRIP_GROUP_ORDER.filter((s) => byStatus[s].length > 0).map((s) => (
      <section key={s} aria-label={TRIP_STATUS[s].label}>
        <div className="section-label">
          {TRIP_STATUS[s].label} <span className="section-label__count">{byStatus[s].length}</span>
        </div>
        <div className="list">{byStatus[s].map(card)}</div>
      </section>
    ))

  const showChips = status === 'loading' || (status === 'ready' && trips.length > 0)

  return (
    <>
      <LargeHeader title="Поездки" />
      {showChips && <Chips label="Фильтр по статусу" options={chipOptions} value={filter} onChange={setFilter} />}
      {content}
      {status === 'ready' && (
        <button type="button" className="fab" aria-label="Добавить поездку" onClick={openNew}>
          <Icon name="plus" />
        </button>
      )}
      {creating != null && user && (
        <TripFormSheet key={creating} uid={user.id} trip={null} onClose={() => setCreating(null)} onSaved={upsertLocal} />
      )}
    </>
  )
}
