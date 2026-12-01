import { supabase } from '../lib/supabase'
import type { Profile } from './context'

// Свой профиль: UPDATE выдан только на display_name и avatar_path (column grants), RLS — только своя строка.

const COLUMNS = 'id, display_name, avatar_path, email, created_at'

export const DISPLAY_NAME_MAX = 30

export async function updateDisplayName(uid: string, displayName: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').update({ display_name: displayName }).eq('id', uid).select(COLUMNS).single()
  if (error) throw error
  return data
}

/** path обязан начинаться с `${uid}/` (CHECK в БД и политика Storage). null — удалить фото. */
export async function updateAvatarPath(uid: string, path: string | null): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', uid).select(COLUMNS).single()
  if (error) throw error
  return data
}

/** Имя: 1–30 символов после trim (как CHECK в БД). */
export function displayNameError(value: string): string | null {
  const v = value.trim()
  if (!v) return 'Имя не может быть пустым'
  if (v.length > DISPLAY_NAME_MAX) return `Не длиннее ${DISPLAY_NAME_MAX} символов (сейчас ${v.length})`
  return null
}
