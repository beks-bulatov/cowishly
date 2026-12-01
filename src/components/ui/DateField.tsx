import { formatIsoDate } from '../../lib/format'
import { Icon } from './Icon'

type Props = {
  /** «2027-03-12» или '' */
  value: string
  onChange: (value: string) => void
  /** Подпись для VoiceOver: «Дата начала» */
  label: string
  invalid?: boolean
  disabled?: boolean
  min?: string
  max?: string
}

/**
 * Дата как кнопка-поле: видимый текст «12 мар 2027» / «Не выбрано», поверх — прозрачный нативный
 * <input type="date"> (тап открывает системный picker iOS). Если дата выбрана — кнопка «×» очищает.
 */
export function DateField({ value, onChange, label, invalid = false, disabled = false, min, max }: Props) {
  const text = value ? formatIsoDate(value) : ''
  return (
    <div className={`input input--date${value ? '' : ' is-empty'}${disabled ? ' is-disabled' : ''}`}>
      <span className="input--date__text" aria-hidden="true">
        {text || 'Не выбрано'}
      </span>
      <input
        type="date"
        className="date-native"
        aria-label={label}
        aria-invalid={invalid || undefined}
        value={value}
        min={min}
        max={max}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      {value ? (
        <button type="button" className="date-clear" aria-label={`Очистить: ${label.toLowerCase()}`} disabled={disabled} onClick={() => onChange('')}>
          <Icon name="x" size={18} />
        </button>
      ) : (
        <Icon name="calendar" size={20} />
      )}
    </div>
  )
}
