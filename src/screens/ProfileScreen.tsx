import { useCallback, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatDate } from '../lib/format'
import { useAuth } from '../auth/useAuth'
import { useProfiles } from '../profiles/useProfiles'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { ErrorState } from '../components/ui/ErrorState'
import { Icon } from '../components/ui/Icon'
import { LargeHeader } from '../components/ui/LargeHeader'
import { Skeleton } from '../components/ui/Skeleton'
import { useToast } from '../components/ui/useToast'

// Этап 3: просмотр + выход. Смена имени и аватара — Этап 6.
export function ProfileScreen() {
  const { user } = useAuth()
  const { status, me, partner, toneOf, reload } = useProfiles()
  const toast = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)

  const closeDialog = useCallback(() => setConfirmOpen(false), [])

  async function signOut() {
    setSigningOut(true)
    // scope: 'local' — выходим только на этом устройстве; сессия удаляется даже без сети.
    const { error } = await supabase.auth.signOut({ scope: 'local' })
    setSigningOut(false)
    if (error) {
      setConfirmOpen(false)
      toast({ text: 'Не удалось выйти. Попробуйте ещё раз.', icon: 'alert' })
    }
    // При успехе AuthProvider получит SIGNED_OUT, RequireAuth уведёт на #/login.
  }

  if (status === 'loading') return <ProfileSkeleton />
  if (status === 'error' || !me) {
    return (
      <>
        <LargeHeader title="Профиль" />
        <ErrorState onRetry={reload} />
      </>
    )
  }

  const email = me.email ?? user?.email ?? ''

  return (
    <>
      <LargeHeader title="Профиль" />
      <div className="profile-head">
        <div className="avatar-edit">
          <Avatar name={me.display_name} size="lg" tone={toneOf(me.id)} />
        </div>
        <div className="profile-name">{me.display_name}</div>
        {email && <div className="profile-mail">{email}</div>}
      </div>

      <div className="section-label" style={{ paddingTop: 0 }}>
        Аккаунт
      </div>
      <div className="group">
        <div className="row">
          <span className="row__label">
            <span className="row__title">Имя</span>
          </span>
          <span className="row__value">{me.display_name}</span>
        </div>
        <div className="row">
          <span className="row__label">
            <span className="row__title">Эл. почта</span>
          </span>
          <span className="row__value min-w-0 truncate">{email}</span>
          <Icon name="lock" className="icon-trail" />
        </div>
      </div>

      <div className="section-label">Вместе с</div>
      <div className="group">
        {partner ? (
          <div className="row">
            <Avatar name={partner.display_name} size="md" tone={toneOf(partner.id)} />
            <span className="row__label">
              <span className="row__title">{partner.display_name}</span>
              <br />
              <span className="row__sub">
                {[partner.email, `в Cowishly с ${formatDate(partner.created_at)}`].filter(Boolean).join(' · ')}
              </span>
            </span>
          </div>
        ) : (
          <div className="row">
            <span className="row__label">
              <span className="row__title">Пока никого</span>
              <br />
              <span className="row__sub">Партнёр появится здесь после регистрации</span>
            </span>
          </div>
        )}
      </div>

      <div className="px-4 mt-6">
        <Button variant="danger" block icon="logout" onClick={() => setConfirmOpen(true)}>
          Выйти
        </Button>
      </div>
      <p className="app-version">Cowishly · версия {__APP_VERSION__}</p>

      <Dialog
        open={confirmOpen}
        icon="logout"
        title="Выйти из аккаунта?"
        text="Чтобы вернуться, понадобятся почта и пароль. Данные останутся на месте."
        confirmText="Выйти"
        confirmLoadingText="Выходим…"
        loading={signingOut}
        onConfirm={() => void signOut()}
        onCancel={closeDialog}
      />
    </>
  )
}

function ProfileSkeleton() {
  return (
    <div aria-busy="true" aria-label="Загрузка">
      <LargeHeader title="Профиль" />
      <div className="profile-head">
        <Skeleton width={104} height={104} radius="50%" className="mb-3" />
        <Skeleton width={120} height={20} />
        <Skeleton width={160} className="mt-2" />
      </div>
      <div className="group flex flex-col gap-5 p-4">
        <Skeleton width="70%" />
        <Skeleton width="85%" />
      </div>
      <div className="group mt-6 flex items-center gap-3 p-4">
        <Skeleton width={40} height={40} radius="50%" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton width="40%" />
          <Skeleton width="75%" />
        </div>
      </div>
    </div>
  )
}
