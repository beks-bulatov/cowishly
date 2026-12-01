import { useCallback, useEffect, useState } from 'react'
import type { PhotoState } from '../components/ui/PhotoField'
import { useToast } from '../components/ui/useToast'
import { isNetworkError } from './errors'
import { compressImage, ImageDecodeError, ImageTooLargeError } from './images'
import { newPhotoPath, uploadPhoto, useSignedUrls, type PhotoEntity } from './photos'

export type PhotoUploadResult =
  /** path — что записать в строку; uploaded — только что загруженный файл (удалить, если строка не сохранится) */
  | { ok: true; path: string | null; uploaded: string | null }
  | { ok: false }

/**
 * Черновик фото в форме: выбор → сжатие на клиенте → превью; загрузка в Storage — при сохранении.
 * Общий для желаний, обложек поездок и мест.
 */
export function usePhotoDraft(initialPath: string | null) {
  const toast = useToast()
  const [photo, setPhoto] = useState<PhotoState>(() => (initialPath ? { kind: 'existing', path: initialPath } : { kind: 'none' }))
  const [processing, setProcessing] = useState(false)
  const [uploading, setUploading] = useState(false)

  const existingPath = photo.kind === 'existing' ? photo.path : null
  const signed = useSignedUrls([existingPath])
  const existingUrl = existingPath ? (signed[existingPath] ?? null) : null

  // Освобождаем objectURL превью.
  const previewUrl = photo.kind === 'new' ? photo.previewUrl : null
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  const pick = useCallback(
    async (file: File) => {
      setProcessing(true)
      try {
        const img = await compressImage(file)
        setPhoto({ kind: 'new', blob: img.blob, ext: img.ext, previewUrl: URL.createObjectURL(img.blob) })
      } catch (e) {
        console.error('[Cowishly] compress:', e)
        toast({
          icon: 'alert',
          text:
            e instanceof ImageTooLargeError
              ? 'Фото слишком большое. Выберите другое.'
              : e instanceof ImageDecodeError
                ? 'Не удалось открыть фото. Выберите JPEG, PNG или HEIC.'
                : 'Не удалось обработать фото. Попробуйте ещё раз.',
        })
      } finally {
        setProcessing(false)
      }
    },
    [toast],
  )

  const remove = useCallback(() => setPhoto({ kind: 'none' }), [])

  /** Загрузить выбранное фото в `${uid}/${entity}/…`. При ошибке показывает тост и возвращает ok: false. */
  const upload = useCallback(
    async (uid: string, entity: PhotoEntity): Promise<PhotoUploadResult> => {
      if (photo.kind === 'none') return { ok: true, path: null, uploaded: null }
      if (photo.kind === 'existing') return { ok: true, path: photo.path, uploaded: null }
      setUploading(true)
      const path = newPhotoPath(uid, entity, photo.ext)
      try {
        await uploadPhoto(path, photo.blob)
        return { ok: true, path, uploaded: path }
      } catch (err) {
        console.error('[Cowishly] upload:', err)
        toast({ icon: 'alert', text: isNetworkError(err) ? 'Нет связи. Фото не загрузилось.' : 'Не удалось загрузить фото. Попробуйте ещё раз.' })
        return { ok: false }
      } finally {
        setUploading(false)
      }
    },
    [photo, toast],
  )

  return {
    processing,
    upload,
    /** Пропсы для <PhotoField /> (кроме disabled/label). */
    field: {
      photo,
      existingUrl,
      processing,
      uploading,
      onPick: (f: File) => void pick(f),
      onRemove: remove,
    },
  }
}
