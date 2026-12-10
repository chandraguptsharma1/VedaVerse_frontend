export const API = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '')
export const token = () => sessionStorage.getItem('office.admin') || ''
const nativeFetch = window.fetch.bind(window)
// Existing office controls use fetch too. Only attach credentials to our backend.
window.fetch = (input, init = {}) => {
  const url = new URL(typeof input === 'string' ? input : input.url, window.location.href)
  if (url.origin === new URL(API, window.location.href).origin && url.pathname.startsWith('/api/') && !url.pathname.startsWith('/api/public/')) {
    const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined))
    if (token()) headers.set('Authorization', `Bearer ${token()}`)
    return nativeFetch(input, { ...init, headers })
  }
  return nativeFetch(input, init)
}
export async function api(path, body, method = body === undefined ? 'GET' : 'POST') {
  const res = await fetch(`${API}${path}`, { method, headers: { 'Content-Type': 'application/json' }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) })
  let data
  try { data = await res.json() } catch { throw new Error('Backend returned an invalid response') }
  if (!res.ok) throw new Error(typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail || 'Request failed'))
  return data
}
export async function download(path) {
  const response = await fetch(`${API}${path}`)
  if (!response.ok) { const data = await response.json(); throw new Error(data.detail || 'Download failed') }
  const url = URL.createObjectURL(await response.blob())
  const link = document.createElement('a'); link.href = url; link.download = 'landing-page.zip'; link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
