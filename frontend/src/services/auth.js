async function request(action, body) {
  const response = await fetch('/api/auth/' + action, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(body),
    credentials: 'same-origin',
    signal: AbortSignal.timeout(20000),
  }).catch(() => null)
  const data = await response?.json().catch(() => null)
  if (action === 'me' && response?.status === 401) return null
  if (!response?.ok || (action !== 'logout' && !data?.user?.email)) {
    throw new Error(data?.error || 'Could not reach the account service. Please try again.')
  }
  return data?.user
}

export const currentUser = () => request('me')
export const login = credentials => request('login', credentials)
export const signup = credentials => request('signup', credentials)
export const logout = () => request('logout', {})
export const saveProfile = (email, profile) => request('profile', { email, profile })
