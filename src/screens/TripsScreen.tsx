import { EmptyState } from '../components/ui/EmptyState'
import { LargeHeader } from '../components/ui/LargeHeader'

// Этап 3: каркас. Список поездок, FAB и форма — Этап 5.
export function TripsScreen() {
  return (
    <>
      <LargeHeader title="Поездки" />
      <EmptyState icon="globe" title="Куда поедем?" text="Добавьте страну и город — даже если это пока только мечта." />
    </>
  )
}
