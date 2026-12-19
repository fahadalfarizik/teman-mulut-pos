
const variants = {
  neutral: 'bg-background text-text-secondary',
  primary: 'bg-primary-soft text-primary',
  success: 'bg-success-soft text-success',
  warning: 'bg-warning-soft text-warning',
  danger: 'bg-danger-soft text-danger',
  info: 'bg-info-soft text-info',
}

export default function Badge({
  children,
  variant = 'neutral',
  className = '',
  ...props
}) {
  return (
    <span
      {...props}
      className={[
        'inline-flex items-center gap-1',
        'rounded-full px-2.5 py-1',
        'text-caption font-semibold',
        variants[variant] || variants.neutral,
        className,
      ].join(' ')}
    >
      {children}
    </span>
  )
}
