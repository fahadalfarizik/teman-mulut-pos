
export default function Card({
  children,
  className = '',
  padding = true,
  ...props
}) {
  return (
    <div
      {...props}
      className={[
        'rounded-card border border-border',
        'bg-surface shadow-card',
        padding ? 'p-4' : '',
        className,
      ].join(' ')}
    >
      {children}
    </div>
  )
}
