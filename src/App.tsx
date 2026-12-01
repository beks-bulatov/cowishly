import { HashRouter, Navigate, Route, Routes } from 'react-router'
import { AuthProvider } from './auth/AuthProvider'
import { GuestOnly, RequireAuth } from './auth/RequireAuth'
import { isSupabaseConfigured } from './lib/supabase'
import { AppLayout } from './screens/AppLayout'
import { ConfigErrorScreen } from './screens/ConfigErrorScreen'
import { LoginScreen } from './screens/LoginScreen'
import { ProfileScreen } from './screens/ProfileScreen'
import { RegisterScreen } from './screens/RegisterScreen'
import { TogetherScreen } from './screens/TogetherScreen'
import { TripDetailScreen } from './screens/TripDetailScreen'
import { TripsScreen } from './screens/TripsScreen'
import { WishlistsScreen } from './screens/WishlistsScreen'

export default function App() {
  if (!isSupabaseConfigured) return <ConfigErrorScreen />
  return (
    <HashRouter>
      <AuthProvider>
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/login" element={<LoginScreen />} />
            <Route path="/register" element={<RegisterScreen />} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/wishlists" element={<WishlistsScreen />} />
              <Route path="/trips" element={<TripsScreen />} />
              <Route path="/trips/:id" element={<TripDetailScreen />} />
              <Route path="/together" element={<TogetherScreen />} />
              <Route path="/profile" element={<ProfileScreen />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/wishlists" replace />} />
        </Routes>
      </AuthProvider>
    </HashRouter>
  )
}
