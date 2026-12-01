import { Icon } from './Icon'
import type { IconName } from './icons'

type Option<T extends string> = { value: T; label: string; icon: IconName }

type Props<T extends string> = {
  options: Option<T>[]
  value: T | null
  onChange: (value: T) => void
  labelledBy?: string
  describedBy?: string
  invalid?: boolean
}

/** Выбор категории плитками 64 px, 3 в ряд. Выбрана — accent-soft + рамка accent. */
export function ChoiceGrid<T extends string>({ options, value, onChange, labelledBy, describedBy, invalid }: Props<T>) {
  return (
    <div className="choice-grid" role="radiogroup" aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={invalid || undefined}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="choice"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
        >
          <Icon name={o.icon} />
          {o.label}
        </button>
      ))}
    </div>
  )
}
