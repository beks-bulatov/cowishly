import { createContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export type AuthState = {
  /** true, пока не прочитали сессию из localStorage */
  loading: boolean
  session: Session | null
  user: User | null
}

export const AuthContext = createContext<AuthState | null>(null)
