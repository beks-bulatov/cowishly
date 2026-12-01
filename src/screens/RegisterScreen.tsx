import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { AUTH_ERROR_TEXT, classifyAuthError } from '../lib/authErrors'
import { Banner } from '../components/ui/Banner'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { PasswordField } from '../components/ui/PasswordField'
import { TextField } from '../components/ui/TextField'
import { AuthLayout } from './AuthLayout'
import { NAME_MAX, PASSWORD_MIN, emailError } from './validation'

type Errors = { name?: string; email?: string; password?: string; form?: string; closed?: boolean }

export function RegisterScreen() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)
  const [checkMail, setCheckMail] = useState<string | null>(null)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading) return
    const next: Errors = {}
    if (!name.trim()) next.name = 'Введите имя'
    else if (name.trim().length > NAME_MAX) next.name = `Не длиннее ${NAME_MAX} символов`
    const emailMsg = emailError(email)
    if (emailMsg) next.email = emailMsg
    if (password.length < PASSWORD_MIN) next.password = `Пароль короче ${PASSWORD_MIN} символов`
    setErrors(next)
    if (next.name || next.email || next.password) return

    setLoading(true)
    const cleanEmail = email.trim()
    let result: Awaited<ReturnType<typeof supabase.auth.signUp>> | null = null
    let error: unknown
    try {
      result = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { display_name: name.trim() },
          emailRedirectTo: `${window.location.origin}${import.meta.env.BASE_URL}`,
        },
      })
      error = result.error
    } catch (err) {
      error = err
    } finally {
      setLoading(false)
    }

    if (error || !result) {
      const kind = classifyAuthError(error)
      if (kind === 'email_taken') setErrors({ email: AUTH_ERROR_TEXT.email_taken })
      else if (kind === 'invalid_email') setErrors({ email: AUTH_ERROR_TEXT.invalid_email })
      else if (kind === 'weak_password') setErrors({ password: AUTH_ERROR_TEXT.weak_password })
      else if (kind === 'signup_closed') setErrors({ form: AUTH_ERROR_TEXT.signup_closed, closed: true })
      else setErrors({ form: AUTH_ERROR_TEXT[kind] })
      return
    }
    const { data } = result
    // При включённом подтверждении почты Supabase на занятый email отвечает «пустым» user без identities.
    if (data.user && !data.session && data.user.identities?.length === 0) {
      setErrors({ email: AUTH_ERROR_TEXT.email_taken })
      return
    }
    if (!data.session) setCheckMail(cleanEmail)
    // Если сессия есть — AuthProvider её получит, GuestOnly уведёт в приложение.
  }

  if (checkMail) {
    return (
      <AuthLayout>
        <EmptyState
          icon="mail"
          title="Проверьте почту"
          text={`Мы отправили письмо на ${checkMail}. Откройте его и перейдите по ссылке, затем войдите.`}
          action={
            <Link className="btn btn--primary btn--block" to="/login" replace>
              Войти
            </Link>
          }
        />
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <h2 className="auth__title">Регистрация</h2>
      {errors.form && (
        <div className="mb-4">
          <Banner icon={errors.closed ? 'lock' : 'alert'}>{errors.form}</Banner>
        </div>
      )}
      <form className="form" onSubmit={onSubmit} noValidate>
        <TextField
          label="Имя"
          autoComplete="given-name"
          enterKeyHint="next"
          maxLength={NAME_MAX}
          placeholder="Как к вам обращаться"
          value={name}
          onChange={(e) => setName(e.target.value)}
          error={errors.name}
        />
        <TextField
          label="Эл. почта"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          placeholder="name@mail.kz"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <PasswordField
          label="Пароль"
          autoComplete="new-password"
          enterKeyHint="go"
          placeholder="Придумайте пароль"
          hint={`Минимум ${PASSWORD_MIN} символов`}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <Button type="submit" block loading={loading} loadingText="Создаём…">
          Создать аккаунт
        </Button>
      </form>
      <p className="auth__switch">
        Уже есть аккаунт?{' '}
        <Link className="btn btn--sm btn--ghost" to="/login" replace>
          Войти
        </Link>
      </p>
    </AuthLayout>
  )
}
