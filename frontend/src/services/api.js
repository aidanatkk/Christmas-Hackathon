import { isMock, supabase } from '../lib/supabase'
import { mockRequest } from './mock'

const base = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '') + '/api/v1'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

function readDetail(data, status) {
  if (!data || !data.detail) return 'Something went wrong (' + status + ')'
  if (typeof data.detail === 'string') return data.detail
  if (Array.isArray(data.detail)) return data.detail.map(d => d.msg).join(', ')
  return 'Something went wrong'
}

async function token() {
  const { data } = await supabase.auth.getSession()
  return data.session ? data.session.access_token : null
}

export async function request(method, path, body) {
  if (isMock) {
    const res = await mockRequest(method, path, body)
    if (res.status >= 400) throw new ApiError(res.status, readDetail(res.data, res.status))
    return res.data
  }

  const headers = { 'Content-Type': 'application/json' }
  const t = await token()
  if (t) headers.Authorization = 'Bearer ' + t

  let res
  try {
    res = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    })
  } catch (e) {
    throw new ApiError(0, 'Server is not reachable')
  }

  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) throw new ApiError(res.status, readDetail(data, res.status))
  return data
}

export const api = {
  get: path => request('GET', path),
  post: (path, body) => request('POST', path, body || {}),
  patch: (path, body) => request('PATCH', path, body || {}),
  del: path => request('DELETE', path)
}
