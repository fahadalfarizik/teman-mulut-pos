
import { Menu, Monitor } from 'lucide-react'
import { getNavigationItem } from './navigation'

export default function Topbar({
  activePage,
  onOpenMenu,
}) {
  const current = getNavigationItem(activePage)

  return (
    <header className="sticky top-0 z-30 flex min-h-18 items-center justify-between gap-3 border-b border-border bg-surface px-4 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Buka menu navigasi"
          className="flex size-11 shrink-0 items-center justify-center rounded-control text-primary hover:bg-primary-soft md:hidden"
        >
          <Menu className="size-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-heading-md font-bold text-text-primary">
            {current.title}
          </h1>

          <p className="hidden text-caption text-text-secondary sm:block">
            {current.description}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 rounded-full bg-primary-soft px-3 py-2 text-caption font-semibold text-primary">
        <Monitor aria-hidden="true" className="size-4" />
        <span className="hidden sm:inline">
          Mode demo
        </span>
        <span className="sm:hidden">
          Demo
        </span>
      </div>
    </header>
  )
}
