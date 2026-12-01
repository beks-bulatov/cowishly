import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { supabase } from '../lib/supabase'
import { AUTH_ERROR_TEXT, classifyAuthError } from '../lib/authErrors'
import { Banner } from '../components/ui/Banner'
import { Button } from '../components/ui/Button'
import { PasswordField } from '../components/ui/PasswordField'
import { TextField } from '../components/ui/TextField'
import { AuthLayout } from './AuthLayout'
import { emailError } from './validation'

type Errors = { email?: string | boolean; password?: string | boolean; form?: string }

export function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (loading) return
    const next: Errors = {}
    const emailMsg = emailError(email)
    if (emailMsg) next.email = emailMsg
    if (!password) next.password = 'Введите пароль'
    setErrors(next)
    if (next.email || next.password) return

    setLoading(true)
    let error: unknown
    try {
      const res = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      error = res.error
    } catch (err) {
      error = err
    } finally {
      setLoading(false)
    }
    if (!error) return // AuthProvider получит сессию, GuestOnly уведёт в приложение

    const kind = classifyAuthError(error)
    if (kind === 'invalid_credentials') {
      setErrors({ form: AUTH_ERROR_TEXT.invalid_credentials, email: true, password: true })
    } else if (kind === 'invalid_email') {
      setErrors({ email: AUTH_ERROR_TEXT.invalid_email })
    } else {
      setErrors({ form: AUTH_ERROR_TEXT[kind] })
    }
  }

  return (
    <AuthLayout>
      <h2 className="auth__title">Вход</h2>
      {errors.form && (
        <div className="mb-4">
          <Banner>{errors.form}</Banner>
        </div>
      )}
      <form className="form" onSubmit={onSubmit} noValidate>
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
          autoComplete="current-password"
          enterKeyHint="go"
          placeholder="Пароль"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <Button type="submit" block loading={loading} loadingText="Входим…">
          Войти
        </Button>
      </form>
      <p className="auth__switch">
        Нет аккаунта?{' '}
        <Link className="btn btn--sm btn--ghost" to="/register" replace>
          Зарегистрироваться
        </Link>
      </p>
    </AuthLayout>
  )
}
