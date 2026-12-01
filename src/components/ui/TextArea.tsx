import { useId, type Ref, type TextareaHTMLAttributes } from 'react'
import { Icon } from './Icon'

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'> & {
  label: string
  required?: boolean
  optional?: boolean
  hint?: string
  error?: string
  ref?: Ref<HTMLTextAreaElement>
}

/** Многострочное поле (≥ 96 px, 17 px) с подписью и ошибкой — как TextField. */
export function TextArea({ label, required, optional, hint, error, id, ref, ...rest }: Props) {
  const autoId = useId()
  const inputId = id ?? autoId
  const msgId = `${inputId}-msg`
  return (
    <div className={`field${error ? ' has-error' : ''}`}>
      <label className="field__label" htmlFor={inputId}>
        {label}
        {required && <span className="req"> *</span>}
        {optional && <span className="opt"> · необязательно</span>}
      </label>
      <textarea
        ref={ref}
        id={inputId}
        className="textarea"
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? msgId : undefined}
        {...rest}
      />
      {error ? (
        <p className="field__error" id={msgId}>
          <Icon name="alert" />
          {error}
        </p>
      ) : hint ? (
        <p className="field__hint" id={msgId}>
          {hint}
        </p>
      ) : null}
    </div>
  )
}
