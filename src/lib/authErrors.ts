import { isAuthError } from '@supabase/supabase-js'

export type AuthErrorKind =
  | 'invalid_credentials'
  | 'email_taken'
  | 'signup_closed'
  | 'email_not_confirmed'
  | 'invalid_email'
  | 'weak_password'
  | 'rate_limit'
  | 'network'
  | 'unknown'

export const AUTH_ERROR_TEXT: Record<AuthErrorKind, string> = {
  invalid_credentials: 'Неверная почта или пароль. Проверьте данные и попробуйте ещё раз.',
  email_taken: 'Эта почта уже зарегистрирована. Войдите в аккаунт.',
  signup_closed: 'Регистрация закрыта: в Cowishly уже двое. Если это вы — войдите.',
  email_not_confirmed: 'Почта ещё не подтверждена. Откройте письмо и перейдите по ссылке.',
  invalid_email: 'Похоже, в адресе опечатка',
  weak_password: 'Пароль слишком простой. Добавьте цифры или буквы.',
  rate_limit: 'Слишком много попыток. Подождите минуту и попробуйте снова.',
  network: 'Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.',
  unknown: 'Что-то пошло не так. Попробуйте ещё раз.',
}

/** Переводит ошибку Supabase Auth в понятный тип. */
export function classifyAuthError(error: unknown): AuthErrorKind {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'network'
  if (!error) return 'unknown'

  const message = error instanceof Error ? error.message : String(error)
  const code = isAuthError(error) ? error.code : undefined
  const status = isAuthError(error) ? error.status : undefined
  const name = error instanceof Error ? error.name : ''

  if (name === 'AuthRetryableFetchError' || name === 'TypeError' || /failed to fetch|network|load failed/i.test(message)) {
    return 'network'
  }
  switch (code) {
    case 'invalid_credentials':
      return 'invalid_credentials'
    case 'user_already_exists':
    case 'email_exists':
      return 'email_taken'
    case 'signup_disabled':
    case 'email_provider_disabled':
      return 'signup_closed'
    case 'email_not_confirmed':
      return 'email_not_confirmed'
    case 'email_address_invalid':
    case 'validation_failed':
      return 'invalid_email'
    case 'weak_password':
      return 'weak_password'
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'rate_limit'
  }
  if (/signups? not allowed/i.test(message)) return 'signup_closed'
  if (/invalid login credentials/i.test(message)) return 'invalid_credentials'
  if (/already registered/i.test(message)) return 'email_taken'
  if (status === 429) return 'rate_limit'
  return 'unknown'
}
