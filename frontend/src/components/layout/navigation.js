
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  ReceiptText,
  Sparkles,
  BarChart3,
  Settings,
} from 'lucide-react'

export const navigationItems = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    title: 'Dashboard',
    description: 'Ringkasan aktivitas usaha',
    icon: LayoutDashboard,
  },
  {
    id: 'pos',
    label: 'Kasir POS',
    title: 'Kasir POS',
    description: 'Kelola pesanan pelanggan',
    icon: ShoppingCart,
  },
  {
    id: 'products',
    label: 'Produk',
    title: 'Manajemen Produk',
    description: 'Kelola katalog menu Teman Mulut',
    icon: Package,
  },
  {
    id: 'transactions',
    label: 'Transaksi',
    title: 'Riwayat Transaksi',
    description: 'Lihat dan telusuri transaksi',
    icon: ReceiptText,
  },
  {
    id: 'ai',
    label: 'Teman AI',
    title: 'Teman AI',
    description: 'Asisten pemrosesan pesanan',
    icon: Sparkles,
  },
  {
    id: 'analytics',
    label: 'Analitik',
    title: 'Analitik Penjualan',
    description: 'Pantau performa penjualan',
    icon: BarChart3,
  },
  {
    id: 'settings',
    label: 'Pengaturan',
    title: 'Pengaturan',
    description: 'Konfigurasi aplikasi',
    icon: Settings,
  },
]

export function getNavigationItem(pageId) {
  return (
    navigationItems.find((item) => item.id === pageId) ??
    navigationItems[1]
  )
}
