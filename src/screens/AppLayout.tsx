import { Outlet, useLocation, useMatch } from 'react-router'
import { TabBar } from '../components/ui/TabBar'
import { ToastProvider } from '../components/ui/ToastProvider'
import { ProfilesProvider } from '../profiles/ProfilesProvider'

/** Каркас вкладок: скроллится только <main>, таб-бар закреплён снизу с safe-area. */
export function AppLayout() {
  const { pathname } = useLocation()
  // Деталь поездки: обложка от самого верха (под статус-баром), без отступа сверху.
  const hero = useMatch('/trips/:id') != null
  return (
    <ProfilesProvider>
      <div className="app">
        <ToastProvider>
          {/* key: при смене вкладки скролл начинается сверху */}
          <main className={hero ? 'screen screen--hero' : 'screen'} key={pathname}>
            <Outlet />
          </main>
          <TabBar />
        </ToastProvider>
      </div>
    </ProfilesProvider>
  )
}
