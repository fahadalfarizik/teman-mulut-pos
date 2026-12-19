
import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'
import IconButton from './IconButton'

const sizes = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
}

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = dialogRef.current

    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    if (!open) return

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow =
        previousOverflow
    }
  }, [open])

  function handleCancel(event) {
    event.preventDefault()
    onClose?.()
  }

  function handleBackdrop(event) {
    if (!closeOnBackdrop) return

    if (event.target === event.currentTarget) {
      onClose?.()
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={
        description ? descriptionId : undefined
      }
      onCancel={handleCancel}
      onClick={handleBackdrop}
      className={[
        'fixed inset-0 m-auto',
        'w-[calc(100%-2rem)]',
        'max-h-[calc(100dvh-2rem)]',
        'overflow-y-auto rounded-card',
        'border border-border bg-surface',
        'text-text-primary shadow-xl',
        'backdrop:bg-black/40',
        sizes[size] || sizes.md,
      ].join(' ')}
    >
      <div>
        <header className="flex items-start justify-between gap-4 border-b border-border p-5">
          <div>
            <h2
              id={titleId}
              className="text-heading-md font-semibold"
            >
              {title}
            </h2>

            {description && (
              <p
                id={descriptionId}
                className="mt-1 text-label text-text-secondary"
              >
                {description}
              </p>
            )}
          </div>

          <IconButton
            icon={X}
            label="Tutup dialog"
            onClick={onClose}
          />
        </header>

        <div className="p-5">
          {children}
        </div>

        {footer && (
          <footer className="flex flex-wrap justify-end gap-2 border-t border-border p-5">
            {footer}
          </footer>
        )}
      </div>
    </dialog>
  )
}
