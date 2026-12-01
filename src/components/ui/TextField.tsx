import { useId, type InputHTMLAttributes, type ReactNode, type Ref } from 'react'
import { Icon } from './Icon'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> & {
  label: string
  required?: boolean
  optional?: boolean
  hint?: string
  /** Текст ошибки под полем. `true` — только подсветка (ошибка в общем баннере). */
  error?: string | boolean
  /** Кнопка внутри поля справа (например, «показать пароль») */
  trailing?: ReactNode
  /** Неинтерактивный суффикс внутри поля справа (например, «₸») */
  suffix?: string
  ref?: Ref<HTMLInputElement>
}

/** Поле ввода: подпись 13/600 над полем, поле 50 px, 17 px. */
export function TextField({ label, required, optional, hint, error, trailing, suffix, id, ref, ...input }: Props) {
  const autoId = useId()
  const inputId = id ?? autoId
  const msgId = `${inputId}-msg`
  const errorText = typeof error === 'string' && error.trim() ? error : null
  const hasError = Boolean(error)
  const control = (
    <input
      ref={ref}
      id={inputId}
      className="input"
      aria-invalid={hasError || undefined}
      aria-describedby={errorText || hint ? msgId : undefined}
      {...input}
    />
  )
  return (
    <div className={`field${hasError ? ' has-error' : ''}`}>
      <label className="field__label" htmlFor={inputId}>
        {label}
        {required && <span className="req"> *</span>}
        {optional && <span className="opt"> · необязательно</span>}
      </label>
      {trailing || suffix ? (
        <div className="input-wrap">
          {control}
          {suffix && (
            <span className="input-wrap__suffix" aria-hidden="true">
              {suffix}
            </span>
          )}
          {trailing && <span className="input-wrap__btn">{trailing}</span>}
        </div>
      ) : (
        control
      )}
      {errorText ? (
        <p className="field__error" id={msgId}>
          <Icon name="alert" />
          {errorText}
        </p>
      ) : hint ? (
        <p className="field__hint" id={msgId}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}
