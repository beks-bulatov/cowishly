import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../auth/useAuth'
import { ProfilesContext, type Profile, type ProfilesState } from './context'

const COLUMNS = 'id, display_name, avatar_path, email, created_at'

// removeChannel асинхронный, а channel(topic) возвращает существующий канал с тем же топиком.
// Уникальный топик на каждую подписку — чтобы не получить уже закрывающийся канал.
let channelSeq = 0

export function ProfilesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null
  const [profiles, setProfiles] = useState<Profile[]>([])
  const [status, setStatus] = useState<ProfilesState['status']>('loading')
  const [attempt, setAttempt] = useState(0)

  const reload = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!userId) return
    let active = true

    const fetchProfiles = async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(COLUMNS)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
      if (!active) return
      if (error) {
        console.error('[Cowishly] profiles:', error.message)
        setStatus('error')
        return
      }
      setProfiles(data)
      setStatus('ready')
    }

    void fetchProfiles()

    // Realtime: партнёр сменил имя/аватар — подтягиваем без перезагрузки.
    const channel = supabase
      .channel(`profiles:${userId}:${++channelSeq}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        void fetchProfiles()
      })
      .subscribe()

    return () => {
      active = false
      void supabase.removeChannel(channel)
    }
  }, [userId, attempt])

  const applyLocal = useCallback((p: Profile) => {
    setProfiles((list) => (list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p]))
  }, [])

  const value = useMemo<ProfilesState>(() => {
    const me = profiles.find((p) => p.id === userId) ?? null
    const partner = profiles.find((p) => p.id !== userId) ?? null
    const firstId = profiles[0]?.id
    return {
      status,
      me,
      partner,
      toneOf: (id) => (id && id === firstId ? 'accent' : 'sage'),
      reload,
      byId: (id) => (id ? (profiles.find((p) => p.id === id) ?? null) : null),
      applyLocal,
    }
  }, [profiles, status, userId, reload, applyLocal])

  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>
}
