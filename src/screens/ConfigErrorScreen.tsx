import { Icon } from '../components/ui/Icon'

/** Нет VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY в сборке. */
export function ConfigErrorScreen() {
  return (
    <div className="app">
      <main className="screen screen--no-tabbar">
        <div className="state" role="alert">
          <div className="state__art state__art--danger">
            <Icon name="cloud-off" />
          </div>
          <h2 className="state__title">Приложение не настроено</h2>
          <p className="state__text">
            Не заданы адрес и ключ сервера. Это ошибка сборки, а не ваших данных — напишите тому, кто
            развернул Cowishly.
          </p>
        </div>
      </main>
    </div>
  )
}
