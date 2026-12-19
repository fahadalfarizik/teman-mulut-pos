
import Button from './Button'

export default function IconButton({
  icon: Icon,
  label,
  variant = 'ghost',
  className = '',
  ...props
}) {
  return (
    <Button
      {...props}
      variant={variant}
      aria-label={label}
      title={label}
      className={[
        'size-11 shrink-0 px-0',
        className,
      ].join(' ')}
    >
      <Icon
        aria-hidden="true"
        className="size-5"
      />
    </Button>
  )
}
