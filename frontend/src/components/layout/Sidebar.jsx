
import { X } from 'lucide-react'
import { navigationItems } from './navigation'

function SidebarContent({
  activePage,
  onNavigate,
  onClose,
  compact = false,
}) {
  return (
    <>
      <div className="flex h-18 items-center justify-between border-b border-border px-4">
        <div className="flex min-w-0 items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}branding/teman-mulut-logo.png`}
            alt="Logo Teman Mulut"
            width={48}
            height={48}
            className="size-12 shrink-0 rounded-full object-contain"
          />

          {!compact && (
            <div className="min-w-0">
              <p className="truncate text-label font-bold text-primary">
                Teman Mulut
              </p>
              <p className="text-caption text-text-secondary">
                SMART POS
              </p>
            </div>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup navigasi"
            className="rounded-control p-2 text-text-secondary hover:bg-background md:hidden"
          >
            <X className="size-5" />
          </button>
        )}
      </div>

      <nav
        aria-label="Navigasi utama"
        className="flex-1 space-y-1 overflow-y-auto px-3 py-5"
      >
        {!compact && (
          <p className="mb-3 px-3 text-caption font-semibold uppercase tracking-wide text-text-secondary">
            Menu Utama
          </p>
        )}

        {navigationItems.map((item) => {
          const Icon = item.icon
          const active = activePage === item.id

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={active ? 'page' : undefined}
              aria-label={compact ? item.label : undefined}
              title={compact ? item.label : undefined}
              className={[
                'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-left transition-colors',
                compact ? 'justify-center' : '',
                active
                  ? 'bg-primary-soft font-semibold text-primary'
                  : 'text-text-secondary hover:bg-background hover:text-text-primary',
              ].join(' ')}
            >
              <Icon
                aria-hidden="true"
                className="size-5 shrink-0"
              />

              {!compact && (
                <span className="min-w-0 truncate text-label">
                  {item.label}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="border-t border-border p-3">
        <div
          className={[
            'flex items-center rounded-control bg-background p-2',
            compact ? 'justify-center' : 'gap-3',
          ].join(' ')}
        >

        <img
          src={`${import.meta.env.BASE_URL}branding/teman-mulut-logo.png`}
          alt="Teman Mulut"
          width={36}
          height={36}
          className="size-9 shrink-0 rounded-full object-contain"
        />


          {!compact && (
            <div className="min-w-0">
              <p className="truncate text-label font-semibold text-text-primary">
                Teman Mulut
              </p>
              <p className="text-caption text-text-secondary">
                Mode pengembangan
              </p>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

export default function Sidebar({
  activePage,
  onNavigate,
  mobileOpen,
  onClose,
}) {
  return (
    <>
      <aside className="hidden h-screen w-18 shrink-0 flex-col border-r border-border bg-surface md:sticky md:top-0 md:flex lg:w-60">
        <div className="hidden h-full flex-col md:flex lg:hidden">
          <SidebarContent
            activePage={activePage}
            onNavigate={onNavigate}
            compact
          />
        </div>

        <div className="hidden h-full flex-col lg:flex">
          <SidebarContent
            activePage={activePage}
            onNavigate={onNavigate}
          />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button
            type="button"
            aria-label="Tutup menu navigasi"
            onClick={onClose}
            className="absolute inset-0 bg-black/40"
          />

          <aside
            aria-label="Menu navigasi mobile"
            className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-border bg-surface shadow-panel"
          >
            <SidebarContent
              activePage={activePage}
              onNavigate={onNavigate}
              onClose={onClose}
            />
          </aside>
        </div>
      )}
    </>
  )
}
