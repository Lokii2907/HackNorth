const BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

// Server error text is never shown to the user; each status maps to plain language.
const MESSAGES = {
  401: 'This action needs the demo access code. Try again and enter it.',
  404: 'That item no longer exists. Refresh and try again.',
  409: 'This request was already decided.',
  422: 'Please check what you entered and try again.',
  503: 'The AI model is unavailable or rate limited. Wait a minute and try again.',
}

const KEY = 'traceguard-access-code'

async function send(path, body) {
  try {
    return await fetch(`${BASE}/api${path}`, body && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Access-Code': encodeURIComponent(localStorage.getItem(KEY) || '') },
      body: JSON.stringify(body),
    })
  } catch {
    throw new Error('Cannot reach the TraceGuard server. Check that the backend is running.')
  }
}

async function request(path, body) {
  let res = await send(path, body)
  if (res.status === 401) {
    const code = window.prompt('Enter the demo access code')
    if (code) {
      localStorage.setItem(KEY, code.trim())
      res = await send(path, body)
    }
  }
  if (!res.ok) throw new Error(MESSAGES[res.status] || 'Something went wrong on the server. Please try again.')
  return res.json()
}

export const api = {
  inbox: () => request('/inbox'),
  run: (body) => request('/run', body),
  presets: () => request('/redteam'),
  redteam: (body) => request('/redteam', body),
  approvals: () => request('/approvals?status=all'),
  decide: (id, approve) => request(`/approvals/${id}`, { approve }),
  audit: () => request('/audit?limit=500'),
  benchmarks: () => request('/benchmarks'),
}
