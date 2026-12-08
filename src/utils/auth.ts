/** sessionExpireMinutes 为 0 时仅在当前会话保存令牌。 */

const TOKEN_KEY = 'zfile-token'
const TOKEN_CHANGE_EVENT = 'zfile-token-change'

export function getToken(): string | null {
  return window.localStorage.getItem(TOKEN_KEY) || window.sessionStorage.getItem(TOKEN_KEY) || null
}

export function setToken(token: string, sessionOnly = false): void {
  // 先清理，避免 localStorage 和 sessionStorage 同时存在导致优先级问题
  clearToken()
  if (sessionOnly) {
    window.sessionStorage.setItem(TOKEN_KEY, token)
  } else {
    window.localStorage.setItem(TOKEN_KEY, token)
  }
  window.dispatchEvent(new CustomEvent(TOKEN_CHANGE_EVENT, { detail: { token } }))
}

export function clearToken(): void {
  window.localStorage.removeItem(TOKEN_KEY)
  window.sessionStorage.removeItem(TOKEN_KEY)
  window.dispatchEvent(new CustomEvent(TOKEN_CHANGE_EVENT, { detail: { token: null } }))
}

export function getTokenKey(): string {
  return TOKEN_KEY
}

export function getTokenChangeEvent(): string {
  return TOKEN_CHANGE_EVENT
}
