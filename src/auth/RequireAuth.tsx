import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './useAuth'
import { SplashScreen } from '../screens/SplashScreen'

/** Пускает дальше только залогиненных. Остальных — на #/login. */
export function RequireAuth() {
  const { loading, session } = useAuth()
  const location = useLocation()
  if (loading) return <SplashScreen />
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  return <Outlet />
}

/** Экраны входа/регистрации: залогиненного сразу уводим в приложение. */
export function GuestOnly() {
  const { loading, session } = useAuth()
  const location = useLocation()
  if (loading) return <SplashScreen />
  if (session) {
    const from = (location.state as { from?: string } | null)?.from
    return <Navigate to={from && from !== '/login' && from !== '/register' ? from : '/wishlists'} replace />
  }
  return <Outlet />
}
