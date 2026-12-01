import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

// Единственный клиент Supabase в приложении.
// Только anon/publishable key. Сервисный (secret) ключ здесь быть не может.
const url = import.meta.env.VITE_SUPABASE_URL?.trim() ?? ''
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? ''

export const isSupabaseConfigured = url !== '' && anonKey !== ''

if (!isSupabaseConfigured) {
  console.error(
    '[Cowishly] Не заданы VITE_SUPABASE_URL и/или VITE_SUPABASE_ANON_KEY. ' +
      'Локально: скопируйте .env.example в .env.local и заполните. ' +
      'В CI: GitHub → Settings → Secrets and variables → Actions → Variables.',
  )
}

export const supabase = createClient<Database>(
  // Заглушки нужны только чтобы createClient не бросил исключение:
  // при отсутствии env приложение показывает экран ошибки и в сеть не ходит.
  isSupabaseConfigured ? url : 'http://localhost.invalid',
  isSupabaseConfigured ? anonKey : 'missing-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      // HashRouter: адрес вида #/wishlists не должен разбираться как OAuth-callback.
      detectSessionInUrl: false,
      storageKey: 'cowishly-auth',
    },
  },
)
