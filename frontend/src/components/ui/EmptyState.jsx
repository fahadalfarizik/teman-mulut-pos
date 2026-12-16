
import { PackageOpen } from 'lucide-react'
import Button from './Button'

export default function EmptyState({
  icon: Icon = PackageOpen,
  title = 'Belum ada data',
  description,
  actionLabel,
  onAction,
  className = '',
}) {
  return (
    <div
      className={[
        'flex flex-col items-center justify-center',
        'gap-3 px-6 py-10 text-center',
        className,
      ].join(' ')}
    >
      <div className="flex size-16 items-center justify-center rounded-full bg-primary-soft">
        <Icon
          aria-hidden="true"
          className="size-8 text-primary"
        />
      </div>

      <h3 className="text-heading-md font-semibold text-text-primary">
        {title}
      </h3>

      {description && (
        <p className="max-w-sm text-label text-text-secondary">
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <Button
          className="mt-2"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      )}
    </div>
  )
}
