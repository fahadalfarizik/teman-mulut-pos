
import {
  LayoutDashboard,
  ShoppingCart,
  ReceiptText,
  Menu,
} from 'lucide-react'

const mobileItems = [
  {
    id: 'dashboard',
    label: 'Beranda',
    icon: LayoutDashboard,
  },
  {
    id: 'pos',
    label: 'Kasir',
    icon: ShoppingCart,
  },
  {
    id: 'transactions',
    label: 'Transaksi',
    icon: ReceiptText,
  },
]

export default function MobileNavigation({
  activePage,
  onNavigate,
  onOpenMenu,
}) {
  return (
    <nav
      aria-label="Navigasi bawah"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-panel md:hidden"
    >
      {mobileItems.map((item) => {
        const Icon = item.icon
        const active = activePage === item.id

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            aria-current={active ? 'page' : undefined}
            className={[
              'flex min-h-16 flex-col items-center justify-center gap-1 px-1',
              active
                ? 'font-semibold text-primary'
                : 'text-text-secondary',
            ].join(' ')}
          >
            <Icon
              aria-hidden="true"
              className="size-5"
            />
            <span className="text-caption">
              {item.label}
            </span>
          </button>
        )
      })}

      <button
        type="button"
        onClick={onOpenMenu}
        className="flex min-h-16 flex-col items-center justify-center gap-1 px-1 text-text-secondary"
      >
        <Menu aria-hidden="true" className="size-5" />
        <span className="text-caption">
          Menu
        </span>
      </button>
    </nav>
  )
}
