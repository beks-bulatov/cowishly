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
  /** rows — плитки «иконка + подпись в строку», 2×2 (категории «Вместе») */
  layout?: 'grid' | 'rows'
}

/** Выбор категории плитками 64 px, 3 в ряд (или 2×2 строками). Выбрана — accent-soft + рамка accent. */
export function ChoiceGrid<T extends string>({ options, value, onChange, labelledBy, describedBy, invalid, layout = 'grid' }: Props<T>) {
  const rows = layout === 'rows'
  return (
    <div className={rows ? 'choice-grid choice-grid--4' : 'choice-grid'} role="radiogroup" aria-labelledby={labelledBy} aria-describedby={describedBy} aria-invalid={invalid || undefined}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className={rows ? 'choice choice--row' : 'choice'}
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
        >
          <Icon name={o.icon} size={rows ? 20 : undefined} />
          {o.label}
        </button>
      ))}
    </div>
  )
}
