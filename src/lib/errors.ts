// Разбор ошибок Supabase/сети — общий для всех экранов.

export function errorCode(e: unknown): string | undefined {
  return typeof e === 'object' && e !== null && 'code' in e && typeof e.code === 'string' ? e.code : undefined
}

export function isNetworkError(e: unknown): boolean {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return true
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String(e.message) : String(e)
  // Safari: «Load failed», Chrome: «Failed to fetch», Firefox: «NetworkError…». Якоря — чтобы «upload failed» не считался сетью.
  return /(^|:\s*)(load failed|failed to fetch|fetch failed)$|networkerror/i.test(msg.trim())
}

/** Текст тоста при неудачном сохранении. */
export function saveErrorText(e: unknown): string {
  if (isNetworkError(e)) return 'Нет связи. Проверьте интернет и попробуйте ещё раз.'
  return 'Не удалось сохранить. Попробуйте ещё раз.'
}
