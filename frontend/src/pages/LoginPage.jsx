import { useState } from 'react'
import { Eye, EyeOff, LockKeyhole, LogIn } from 'lucide-react'
import { loginDemo } from '../services/api'

export default function LoginPage({ onSuccess }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()

    if (loading) return

    setError('')
    setLoading(true)

    try {
      await loginDemo(username.trim(), password)
      setPassword('')
      onSuccess()
    } catch (err) {
      const status = err?.response?.status

      if (status === 401) {
        setError('Username atau password salah.')
      } else if (status === 429) {
        setError('Terlalu banyak percobaan. Tunggu sebentar.')
      } else if (status === 503) {
        setError('Layanan autentikasi belum tersedia.')
      } else {
        setError('Tidak dapat masuk. Periksa koneksi dan coba lagi.')
      }
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'min-h-12 w-full rounded-control border border-border bg-surface px-4 text-body text-text-primary outline-none focus:border-primary focus:ring-2 focus:ring-primary-soft'

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
      <section className="w-full max-w-md rounded-panel border border-border bg-surface p-6 shadow-panel sm:p-8">
        <div className="mb-8 flex flex-col items-center text-center">
          <img
            src={`${import.meta.env.BASE_URL}branding/teman-mulut-logo.png`}
            alt="Logo Teman Mulut"
            width={88}
            height={88}
            className="mb-4 size-22 rounded-full object-contain"
          />

          <p className="text-caption font-bold uppercase tracking-widest text-primary">
            Teman Mulut Smart POS
          </p>

          <h1 className="mt-3 text-heading-lg font-bold text-text-primary">
            Selamat datang kembali
          </h1>

          <p className="mt-2 text-label text-text-secondary">
            Masuk untuk memulai aktivitas kasir.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="demo-username"
              className="mb-2 block text-label font-semibold"
            >
              Username
            </label>

            <input
              id="demo-username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Masukkan username"
              className={inputClass}
              disabled={loading}
              required
            />
          </div>

          <div>
            <label
              htmlFor="demo-password"
              className="mb-2 block text-label font-semibold"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="demo-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Masukkan password"
                className={`${inputClass} pr-12`}
                disabled={loading}
                required
              />

              <button
                type="button"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
                className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-text-secondary"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-control bg-danger-soft p-3 text-label text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !username.trim() || !password}
            className="flex min-h-12 w-full items-center justify-center gap-2 rounded-control bg-primary px-4 font-semibold text-on-primary transition-colors hover:bg-primary-hover disabled:opacity-50"
          >
            <LogIn size={18} aria-hidden="true" />
            {loading ? 'Memverifikasi...' : 'Masuk'}
          </button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-2 rounded-control bg-primary-soft p-3 text-caption text-primary">
          <LockKeyhole size={15} aria-hidden="true" />
          Akses terbatas untuk demo Capstone
        </div>

        <footer className="mt-6 border-t border-border pt-5 text-center text-caption text-text-secondary">
          <p>Capstone Project A26-CS124</p>
          <p className="mt-1">Teman Mulut Smart POS</p>
        </footer>
      </section>
    </main>
  )
}
