// A deployment setting, not a credential or a user-supplied redirect.
export function getDsDashboardUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null
  try {
    const url = new URL(value)
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.streamlit.app') ||
        url.username || url.password || url.port || url.search || url.hash) return null
    return url.href
  } catch {
    return null
  }
}
