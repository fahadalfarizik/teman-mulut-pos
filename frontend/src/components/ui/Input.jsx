
import { useId } from 'react'

export default function Input({
  label,
  error,
  helperText,
  icon: Icon,
  id,
  className = '',
  ...props
}) {
  const generatedId = useId()
  const inputId = id || generatedId
  const messageId = `${inputId}-message`

  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="text-label font-medium text-text-primary"
        >
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-text-secondary"
          />
        )}

        <input
          {...props}
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={
            error || helperText ? messageId : undefined
          }
          className={[
            'min-h-11 w-full rounded-control border',
            'bg-surface px-3 py-2 text-label',
            'text-text-primary placeholder:text-text-secondary',
            'focus:border-primary',
            'disabled:cursor-not-allowed disabled:opacity-50',
            Icon ? 'pl-10' : '',
            error ? 'border-danger' : 'border-border',
            className,
          ].join(' ')}
        />
      </div>

      {(error || helperText) && (
        <p
          id={messageId}
          className={[
            'text-caption',
            error ? 'text-danger' : 'text-text-secondary',
          ].join(' ')}
        >
          {error || helperText}
        </p>
      )}
    </div>
  )
}
