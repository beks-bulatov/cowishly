// Простая проверка формата; окончательно email проверяет Supabase.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const PASSWORD_MIN = 8
export const NAME_MAX = 30

export function emailError(email: string): string | null {
  if (!email.trim()) return 'Введите почту'
  if (!EMAIL_RE.test(email.trim())) return 'Похоже, в адресе опечатка'
  return null
}
