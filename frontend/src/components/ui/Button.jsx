
const variants = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-hover',

  secondary:
    'bg-primary-soft text-primary hover:bg-primary-soft/80',

  outline:
    'border border-border bg-surface text-text-primary hover:bg-background',

  ghost:
    'bg-transparent text-text-secondary hover:bg-background',

  danger:
    'bg-danger text-white hover:bg-danger/90',
}

const sizes = {
  sm: 'min-h-9 px-3 text-caption',
  md: 'min-h-11 px-4 text-label',
  lg: 'min-h-12 px-5 text-body',
}

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
  className = '',
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={[
        'inline-flex items-center justify-center gap-2',
        'rounded-control font-semibold transition-colors',
        'disabled:cursor-not-allowed disabled:opacity-50',
        variants[variant] || variants.primary,
        sizes[size] || sizes.md,
        className,
      ].join(' ')}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}

      {children}
    </button>
  )
}
