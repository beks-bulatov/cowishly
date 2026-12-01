import { useCallback, useRef, useState, type ChangeEvent } from 'react'
import { supabase } from '../lib/supabase'
import { formatDate } from '../lib/format'
import { isNetworkError } from '../lib/errors'
import { compressAvatar, ImageDecodeError, ImageTooLargeError } from '../lib/images'
import { getSignedUrls, newPhotoPath, removeOwnPhotos, removePhotos, uploadPhoto } from '../lib/photos'
import { useAuth } from '../auth/useAuth'
import { updateAvatarPath } from '../profiles/api'
import { NameSheet } from '../profiles/NameSheet'
import { useProfiles } from '../profiles/useProfiles'
import { ActionSheet } from '../components/ui/ActionSheet'
import { Avatar } from '../components/ui/Avatar'
import { Button } from '../components/ui/Button'
import { Dialog } from '../components/ui/Dialog'
import { ErrorState } from '../components/ui/ErrorState'
import { Icon } from '../components/ui/Icon'
import { LargeHeader } from '../components/ui/LargeHeader'
import { Skeleton } from '../components/ui/Skeleton'
import { Spinner } from '../components/ui/Spinner'
import { useToast } from '../components/ui/useToast'

function avatarErrorText(e: unknown): string {
  if (e instanceof ImageTooLargeError) return 'Фото слишком большое. Выберите другое.'
  if (e instanceof ImageDecodeError) return 'Не удалось открыть фото. Выберите JPEG, PNG или HEIC.'
  if (isNetworkError(e)) return 'Нет связи. Фото не сохранилось.'
  return 'Не удалось сохранить фото. Попробуйте ещё раз.'
}

/** Профиль: аватар (меню: выбрать / удалить), имя (шит), почта только для чтения, партнёр, выход. */
export function ProfileScreen() {
  const { user } = useAuth()
  const { status, me, partner, toneOf, reload, applyLocal } = useProfiles()
  const toast = useToast()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const [avatarMenu, setAvatarMenu] = useState(false)
  const [avatarBusy, setAvatarBusy] = useState(false)
  const [nameSheet, setNameSheet] = useState<number | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  /** Новое фото: сжатие (квадрат ≤ 512 px) → загрузка → update profiles → удаление старого файла. */
  async function changeAvatar(file: File) {
    if (!user || !me || avatarBusy) return
    const uid = user.id
    const oldPath = me.avatar_path
    setAvatarBusy(true)
    let uploaded: string | null = null
    try {
      const img = await compressAvatar(file)
      const path = newPhotoPath(uid, 'avatar', img.ext)
      await uploadPhoto(path, img.blob)
      uploaded = path
      const saved = await updateAvatarPath(uid, path)
      uploaded = null // строка обновлена — файл больше не сирота
      // Ссылку получаем заранее, чтобы после смены не мелькал инициал.
      await getSignedUrls([path]).catch(() => undefined)
      applyLocal(saved)
      if (oldPath && oldPath !== path) void removeOwnPhotos(uid, [oldPath])
      toast({ text: 'Фото обновлено' })
    } catch (e) {
      console.error('[Cowishly] avatar:', e)
      toast({ icon: 'alert', text: avatarErrorText(e) })
    } finally {
      if (uploaded) void removePhotos([uploaded])
      setAvatarBusy(false)
    }
  }

  async function deleteAvatar() {
    if (!user || !me?.avatar_path || avatarBusy) return
    const oldPath = me.avatar_path
    setAvatarBusy(true)
    try {
      const saved = await updateAvatarPath(user.id, null)
      applyLocal(saved)
      void removeOwnPhotos(user.id, [oldPath])
      toast({ text: 'Фото удалено', icon: 'trash' })
    } catch (e) {
      console.error('[Cowishly] avatar delete:', e)
      toast({ icon: 'alert', text: isNetworkError(e) ? 'Нет связи. Фото не удалено.' : 'Не удалось удалить фото. Попробуйте ещё раз.' })
    } finally {
      setAvatarBusy(false)
    }
  }

  const onFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    // Сбрасываем, чтобы повторный выбор того же файла снова вызвал change.
    e.target.value = ''
    if (file) void changeAvatar(file)
  }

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
          <Avatar name={me.display_name} size="lg" tone={toneOf(me.id)} path={me.avatar_path} />
          {avatarBusy && (
            <div className="avatar-progress">
              <Spinner label="Сохраняем фото" />
            </div>
          )}
          <button
            type="button"
            className="avatar-edit__btn"
            aria-label={me.avatar_path ? 'Сменить фото' : 'Добавить фото'}
            disabled={avatarBusy}
            onClick={() => setAvatarMenu(true)}
          >
            <Icon name="camera" />
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="file-input" tabIndex={-1} aria-hidden="true" onChange={onFile} />
        </div>
        <div className="profile-name">{me.display_name}</div>
        {email && <div className="profile-mail">{email}</div>}
      </div>

      <div className="section-label" style={{ paddingTop: 0 }}>
        Аккаунт
      </div>
      <div className="group">
        <button type="button" className="row" onClick={() => setNameSheet(Date.now())}>
          <span className="row__label">
            <span className="row__title">Имя</span>
          </span>
          <span className="row__value min-w-0 truncate">{me.display_name}</span>
          <Icon name="chevron-right" className="icon-trail" />
        </button>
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
            <Avatar name={partner.display_name} size="md" tone={toneOf(partner.id)} path={partner.avatar_path} />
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

      <ActionSheet
        open={avatarMenu}
        title="Фото профиля"
        onClose={() => setAvatarMenu(false)}
        items={[
          // input.click() — синхронно в обработчике тапа, иначе iOS не откроет выбор фото.
          { label: 'Выбрать фото', icon: 'image', onSelect: () => fileRef.current?.click() },
          ...(me.avatar_path ? [{ label: 'Удалить фото', icon: 'trash' as const, danger: true, onSelect: () => void deleteAvatar() }] : []),
        ]}
      />

      {nameSheet != null && user && (
        <NameSheet
          key={nameSheet}
          uid={user.id}
          current={me.display_name}
          partnerName={partner?.display_name ?? null}
          onClose={() => setNameSheet(null)}
          onSaved={applyLocal}
        />
      )}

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
