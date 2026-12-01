import { Icon } from './Icon'

/** Оценка в карточке: 5 звёзд 16 px. */
export function Stars({ value }: { value: number }) {
  const n = Math.max(0, Math.min(5, Math.round(value)))
  return (
    <span className="stars" role="img" aria-label={`Оценка ${n} из 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Icon key={i} name="star" className={i <= n ? undefined : 'is-off'} />
      ))}
    </span>
  )
}

type InputProps = {
  value: number | null
  onChange: (value: number | null) => void
  disabled?: boolean
  labelledBy?: string
  describedBy?: string
}

/** Ввод оценки: 5 кнопок 44 px. Повторный тап по выбранной звезде снимает оценку. */
export function StarInput({ value, onChange, disabled = false, labelledBy, describedBy }: InputProps) {
  return (
    <div
      className={`star-input${disabled ? ' is-disabled' : ''}`}
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-disabled={disabled || undefined}
    >
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          className={`star-input__btn${value != null && i <= value ? '' : ' is-off'}`}
          role="radio"
          aria-checked={value === i}
          aria-label={`${i} из 5`}
          disabled={disabled}
          onClick={() => onChange(value === i ? null : i)}
        >
          <Icon name="star" />
        </button>
      ))}
    </div>
  )
}
