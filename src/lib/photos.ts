import { useEffect, useMemo, useState } from 'react'
import { supabase } from './supabase'

// Приватный bucket `photos`: в таблицах храним путь, показываем через signed URLs.
// Публичных ссылок (getPublicUrl) в приложении нет.

const BUCKET = 'photos'
const TTL_SECONDS = 60 * 60
/** Обновляем ссылку заранее, чтобы картинка не «протухла» прямо на экране. */
const REFRESH_MARGIN_MS = 5 * 60 * 1000

type Entry = { url: string; expiresAt: number }
const cache = new Map<string, Entry>()
const inflight = new Map<string, Promise<void>>()

// При выходе из аккаунта чистим кеш ссылок, чтобы не держать лишнее состояние.
supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') {
    cache.clear()
    inflight.clear()
  }
})

export type PhotoEntity = 'wishlist' | 'place' | 'trip' | 'avatar'

/** `${uid}/wishlist/${uuid}.jpg` — первая папка обязана быть uid (политика Storage). */
export function newPhotoPath(uid: string, entity: PhotoEntity, ext: 'jpg' | 'webp'): string {
  return `${uid}/${entity}/${crypto.randomUUID()}.${ext}`
}

/** Синхронно: ссылка из кеша, если ещё не истекла. */
export function peekSignedUrl(path: string): string | null {
  const e = cache.get(path)
  return e && e.expiresAt - REFRESH_MARGIN_MS > Date.now() ? e.url : null
}

/** Signed URLs пачкой (один запрос на все недостающие пути), с кешем в памяти до истечения. */
export async function getSignedUrls(paths: readonly string[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter(Boolean))]
  const missing = unique.filter((p) => !peekSignedUrl(p) && !inflight.has(p))

  if (missing.length > 0) {
    const request = (async () => {
      const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(missing, TTL_SECONDS)
      if (error) {
        console.error('[Cowishly] signed urls:', error.message)
        return
      }
      const expiresAt = Date.now() + TTL_SECONDS * 1000
      for (const item of data) {
        if (item.path && item.signedUrl && !item.error) cache.set(item.path, { url: item.signedUrl, expiresAt })
      }
    })()
    const done = request.finally(() => {
      for (const p of missing) inflight.delete(p)
    })
    for (const p of missing) inflight.set(p, done)
  }

  await Promise.all(unique.map((p) => inflight.get(p)).filter(Boolean))

  const out: Record<string, string> = {}
  for (const p of unique) {
    const url = peekSignedUrl(p)
    if (url) out[p] = url
  }
  return out
}

/** Хук: { path → signed URL } для набора путей. Пока ссылки нет — ключа нет (показываем плейсхолдер). */
export function useSignedUrls(paths: readonly (string | null | undefined)[]): Record<string, string> {
  const key = useMemo(
    () => [...new Set(paths.filter((p): p is string => Boolean(p)))].sort().join('\n'),
    [paths],
  )
  const [fetched, setFetched] = useState<Record<string, string>>({})

  useEffect(() => {
    if (!key) return
    let active = true
    void getSignedUrls(key.split('\n')).then((urls) => {
      if (active) setFetched(urls)
    })
    return () => {
      active = false
    }
  }, [key])

  return useMemo(() => {
    const out: Record<string, string> = {}
    if (!key) return out
    for (const p of key.split('\n')) {
      const url = peekSignedUrl(p) ?? fetched[p]
      if (url) out[p] = url
    }
    return out
  }, [key, fetched])
}

/** Загрузка сжатого фото. Путь уникальный, поэтому upsert не нужен. */
export async function uploadPhoto(path: string, blob: Blob): Promise<void> {
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    contentType: blob.type,
    cacheControl: '3600',
    upsert: false,
  })
  if (error) throw error
}

/** Удаление файлов. Ошибки не критичны (файл-сирота лучше, чем сломанное сохранение) — только лог. */
export async function removePhotos(paths: readonly (string | null | undefined)[]): Promise<void> {
  const list = paths.filter((p): p is string => Boolean(p))
  if (list.length === 0) return
  for (const p of list) cache.delete(p)
  try {
    const { error } = await supabase.storage.from(BUCKET).remove(list)
    if (error) console.warn('[Cowishly] remove photos:', error.message)
  } catch (e) {
    console.warn('[Cowishly] remove photos:', e)
  }
}

/**
 * Удалить только свои файлы (первая папка = мой uid). Чужие Storage всё равно не даст удалить
 * (политика delete — по owner_id); файл партнёра остаётся сиротой — известный P2.
 */
export async function removeOwnPhotos(uid: string, paths: readonly (string | null | undefined)[]): Promise<void> {
  await removePhotos(paths.filter((p): p is string => typeof p === 'string' && p.startsWith(`${uid}/`)))
}
