import { Button } from './Button'
import { Icon } from './Icon'

type Props = { text?: string; onRetry?: () => void }

export function ErrorState({ text = 'Проверьте интернет и попробуйте ещё раз.', onRetry }: Props) {
  return (
    <div className="state" role="alert">
      <div className="state__art state__art--danger">
        <Icon name="cloud-off" />
      </div>
      <h2 className="state__title">Не удалось загрузить</h2>
      <p className="state__text">{text}</p>
      {onRetry && (
        <Button variant="secondary" icon="refresh" onClick={onRetry}>
          Повторить
        </Button>
      )}
    </div>
  )
}
