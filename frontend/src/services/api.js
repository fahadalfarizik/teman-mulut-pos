import axios from 'axios'
import { getProductImage } from '../data/productImages'


// VITE_API_BASE_URL should point at the Express API, never at FastAPI.
const configuredBase = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/+$/, '')
const baseURL = configuredBase.endsWith('/api') ? configuredBase + '/v1' : configuredBase

const api = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
})


export function getApiErrorMessage(error) {
  if (
    error?.code === 'ECONNABORTED' ||
    error?.code === 'ETIMEDOUT'
  ) {
    return 'Server terlalu lama merespons. Coba lagi atau lanjutkan secara manual.'
  }

  const backendMessage = error?.response?.data?.message

  if (
    typeof backendMessage === 'string' &&
    backendMessage.trim()
  ) {
    return backendMessage
  }

  if (error?.isAxiosError) {
    if (!error.response) {
      return 'Tidak dapat terhubung ke backend. Pastikan server Express dan PostgreSQL berjalan.'
    }

    return 'Terjadi kesalahan saat menghubungi server.'
  }

  if (
    error instanceof Error &&
    error.message.trim()
  ) {
    return error.message
  }

  return 'Terjadi kesalahan yang tidak diketahui.'
}


export async function fetchProducts() {
  const response = await api.get('/products')

  if (
    response.data?.status !== 'success' ||
    !Array.isArray(response.data.data)
  ) {
    throw new Error('Format data produk dari backend tidak valid.')
  }

  return response.data.data.map((product) => ({
    id: product.sku,
    sku: product.sku,
    name: product.name,
    variant: product.variant,
    category: product.category,
    price: product.price,
    stock: product.stock,
    image: getProductImage(product.sku),
  }))
}

export async function fetchTransactions() {
  const response = await api.get('/transactions')

  if (
    response.data?.status !== 'success' ||
    !Array.isArray(response.data.data)
  ) {
    throw new Error('Format riwayat transaksi dari backend tidak valid.')
  }

  return response.data.data
}

export async function createTransaction(items, method) {
  const payload = {
    items: items.map((item) => ({
      sku: item.sku || item.id,
      qty: item.qty,
    })),
    payment: {
      method,
    },
    channel: 'offline',
  }

  const response = await api.post('/transactions', payload)

  if (
    response.data?.status !== 'success' ||
    !response.data.data?.id
  ) {
    throw new Error('Respons transaksi dari backend tidak valid.')
  }

  return response.data.data
}


let demoCredentials = null

export async function loginDemo(username, password) {
  if (!username || !password || username.includes(':')) {
    throw new Error('Username atau password tidak valid.')
  }

  const target = new URL(baseURL, window.location.origin)

  if (target.protocol !== 'https:' &&
      !['localhost', '127.0.0.1'].includes(target.hostname)) {
    throw new Error('Koneksi login harus menggunakan HTTPS.')
  }

  const credentials = { username, password }

  const response = await api.get('/auth/session', {
    auth: credentials,
    timeout: 15000,
  })

  if (
    response.data?.status !== 'success' ||
    response.data?.data?.authenticated !== true
  ) {
    throw new Error('Respons autentikasi tidak valid.')
  }

  demoCredentials = credentials
  return true
}

export function logoutDemo() {
  demoCredentials = null
}

api.interceptors.request.use((config) => {
  if (demoCredentials) {
    const expected = new URL(baseURL, window.location.origin)
    const target = new URL(
      api.getUri(config),
      window.location.origin
    )

    if (target.origin !== expected.origin) {
      throw new Error('Tujuan API tidak diizinkan.')
    }

    config.auth = demoCredentials
  }

  return config
})


api.interceptors.response.use(
  (response) => response,
  (error) => {
    const sent = error.config?.auth

    if (
      error.response?.status === 401 &&
      demoCredentials &&
      sent?.username === demoCredentials.username &&
      sent?.password === demoCredentials.password
    ) {
      logoutDemo()
      window.dispatchEvent(new Event('demo:unauthorized'))
    }

    return Promise.reject(error)
  }
)

export default api

// All AI credentials are configured on the backend only.
const AI_ENDPOINTS = new Set(['predict-intent', 'extract-order', 'recommend-bundle', 'ask-menu', 'route-intent'])

export async function requestAi(endpoint, payload, signal) {
  if (!AI_ENDPOINTS.has(endpoint)) throw new Error('Fitur AI tidak dikenal.')
  const response = await api.post('/ai/' + endpoint, payload, {
    timeout: 130000,
    signal,
  })
  if (response.data?.status !== 'success' ||
      !response.data.data || typeof response.data.data !== 'object') {
    throw new Error('Format respons layanan AI tidak valid.')
  }
  return response.data.data
}
