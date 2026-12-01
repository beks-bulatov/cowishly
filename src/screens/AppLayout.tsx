import { Outlet, useLocation } from 'react-router'
import { TabBar } from '../components/ui/TabBar'
import { ToastProvider } from '../components/ui/ToastProvider'
import { ProfilesProvider } from '../profiles/ProfilesProvider'

/** Каркас вкладок: скроллится только <main>, таб-бар закреплён снизу с safe-area. */
export function AppLayout() {
  const { pathname } = useLocation()
  return (
    <ProfilesProvider>
      <div className="app">
        <ToastProvider>
          {/* key: при смене вкладки скролл начинается сверху */}
          <main className="screen" key={pathname}>
            <Outlet />
          </main>
          <TabBar />
        </ToastProvider>
      </div>
    </ProfilesProvider>
  )
}
