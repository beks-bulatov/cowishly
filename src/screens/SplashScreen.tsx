import { Spinner } from '../components/ui/Spinner'

/** Пока читаем сессию из localStorage (доли секунды). */
export function SplashScreen() {
  return (
    <div className="app">
      <div className="center-screen text-accent">
        <Spinner label="Загрузка" />
      </div>
    </div>
  )
}
