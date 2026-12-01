import { useId, useRef, useState, type FormEvent } from 'react'
import { Sheet } from '../components/ui/Sheet'
import { TextField } from '../components/ui/TextField'
import { useToast } from '../components/ui/useToast'
import { saveErrorText } from '../lib/errors'
import { DISPLAY_NAME_MAX, displayNameError, updateDisplayName } from './api'
import type { Profile } from './context'

type Props = {
  uid: string
  current: string
  partnerName: string | null
  onClose: () => void
  onSaved: (p: Profile) => void
}

/** Короткий шит «Имя» (по высоте контента), «Готово» — в шапке. */
export function NameSheet({ uid, current, partnerName, onClose, onSaved }: Props) {
  const toast = useToast()
  const formId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [value, setValue] = useState(current)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const error = submitted ? displayNameError(value) : null

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (saving) return
    setSubmitted(true)
    if (displayNameError(value)) {
      inputRef.current?.focus()
      return
    }
    const name = value.trim()
    if (name === current) {
      onClose()
      return
    }
    setSaving(true)
    try {
      const saved = await updateDisplayName(uid, name)
      onSaved(saved)
      toast({ text: 'Имя сохранено' })
      onClose()
    } catch (err) {
      console.error('[Cowishly] save name:', err)
      toast({ icon: 'alert', text: saveErrorText(err) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Sheet
      open
      auto
      title="Имя"
      onClose={onClose}
      busy={saving}
      right={
        <button type="submit" form={formId} className="text-btn text-btn--bold" disabled={saving} aria-busy={saving || undefined}>
          {saving ? 'Сохраняем…' : 'Готово'}
        </button>
      }
    >
      <form id={formId} className="form" noValidate onSubmit={(e) => void onSubmit(e)}>
        <TextField
          ref={inputRef}
          label={partnerName ? `Как вас видит ${partnerName}` : 'Ваше имя'}
          placeholder="Ваше имя"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={error ?? undefined}
          hint={`До ${DISPLAY_NAME_MAX} символов`}
          autoComplete="given-name"
          autoCapitalize="words"
          enterKeyHint="done"
        />
      </form>
    </Sheet>
  )
}
