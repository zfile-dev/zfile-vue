import type { Router } from 'vue-router'

const GUEST_LOGIN_REDIRECT_KEY = 'zfile-guest-login-redirect'
const GUEST_LOGIN_REDIRECT_EXPIRE_MS = 10 * 60 * 1000

const RESERVED_LOGIN_REDIRECT_PREFIXES = [
  '/login',
  '/admin',
  '/guest',
  '/install',
  '/401',
  '/403',
  '/404',
  '/500',
]

interface PendingGuestLoginRedirect {
  target: string
  createdAt: number
}

export const normalizeLoginRedirectTarget = (value: unknown): string => {
  const rawValue = Array.isArray(value) ? value[0] : value
  if (typeof rawValue !== 'string') {
    return ''
  }

  // 先按浏览器规则剥离控制字符，避免协议相对 URL 绕过前缀校验。
  const normalized = rawValue.trim().replace(/[\t\n\r]/g, '')
  if (
    !normalized ||
    !normalized.startsWith('/') ||
    normalized.startsWith('//') ||
    normalized.startsWith('/\\')
  ) {
    return ''
  }

  if (/^[a-zA-Z][a-zA-Z\d+.-]*:/.test(normalized)) {
    return ''
  }

  return normalized
}

export const sanitizeSameOriginRedirect = (value: unknown): string => {
  const rawValue = Array.isArray(value) ? value[0] : value
  if (typeof rawValue !== 'string') {
    return ''
  }

  const stripped = rawValue.replace(/[\t\n\r]/g, '')
  if (!stripped.startsWith('/') || stripped.startsWith('//') || stripped.startsWith('/\\')) {
    return ''
  }

  try {
    return new URL(stripped, window.location.origin).origin === window.location.origin
      ? stripped
      : ''
  } catch {
    return ''
  }
}

/** 后台通配兜底视为失效；前台存储源通配路由由页面运行时校验。 */
export const isResolvableAdminRedirect = (router: Router, target: unknown): boolean => {
  const normalized = normalizeLoginRedirectTarget(target)
  if (!normalized) {
    return false
  }

  try {
    const resolved = router.resolve(normalized)
    const matched = resolved.matched
    if (!matched.length) {
      return false
    }

    const lastPath = matched[matched.length - 1].path
    const isWildcardFallback = /\(\.\*\)\*$/.test(lastPath)
    return !(isWildcardFallback && lastPath.startsWith('/admin'))
  } catch {
    return false
  }
}

export const isResolvableAdminPage = (router: Router, target: unknown): boolean => {
  const normalized = normalizeLoginRedirectTarget(target)
  if (!normalized) {
    return false
  }

  try {
    const resolved = router.resolve(normalized)
    if (resolved.path !== '/admin' && !resolved.path.startsWith('/admin/')) {
      return false
    }

    const matched = resolved.matched
    if (!matched.length) {
      return false
    }

    const lastPath = matched[matched.length - 1].path
    return !/\(\.\*\)\*$/.test(lastPath)
  } catch {
    return false
  }
}

export const resolveAdminEntryTarget = (router: Router, configuredTarget: unknown): string => {
  const normalized = normalizeLoginRedirectTarget(configuredTarget)
  return isResolvableAdminPage(router, normalized) ? normalized : '/admin/dashboard'
}

export const isAdminLoginRedirectTarget = (value: unknown): boolean => {
  const normalized = normalizeLoginRedirectTarget(value)
  const path = normalized.split(/[?#]/)[0]
  return path === '/admin' || path.startsWith('/admin/')
}

export const isGuestLoginRedirectTarget = (value: unknown): boolean => {
  const normalized = normalizeLoginRedirectTarget(value)
  if (!normalized) {
    return false
  }

  return !RESERVED_LOGIN_REDIRECT_PREFIXES.some((prefix) => {
    return normalized === prefix || normalized.startsWith(`${prefix}/`)
  })
}

export const rememberGuestLoginRedirect = (value: unknown): string => {
  const target = normalizeLoginRedirectTarget(value)
  if (!isGuestLoginRedirectTarget(target)) {
    clearGuestLoginRedirect()
    return ''
  }

  const payload: PendingGuestLoginRedirect = {
    target,
    createdAt: Date.now(),
  }

  try {
    window.sessionStorage.setItem(GUEST_LOGIN_REDIRECT_KEY, JSON.stringify(payload))
  } catch (error) {
    console.warn('[auth] remember guest login redirect failed', error)
  }

  return target
}

export const clearGuestLoginRedirect = (): void => {
  try {
    window.sessionStorage.removeItem(GUEST_LOGIN_REDIRECT_KEY)
  } catch (error) {
    console.warn('[auth] clear guest login redirect failed', error)
  }
}

export const readGuestLoginRedirect = (): string => {
  try {
    const raw = window.sessionStorage.getItem(GUEST_LOGIN_REDIRECT_KEY)
    if (!raw) {
      return ''
    }

    const parsed = JSON.parse(raw) as Partial<PendingGuestLoginRedirect>
    const target = normalizeLoginRedirectTarget(parsed.target)
    const createdAt = typeof parsed.createdAt === 'number' ? parsed.createdAt : 0

    if (
      !isGuestLoginRedirectTarget(target) ||
      createdAt <= 0 ||
      Date.now() - createdAt > GUEST_LOGIN_REDIRECT_EXPIRE_MS
    ) {
      clearGuestLoginRedirect()
      return ''
    }

    return target
  } catch {
    clearGuestLoginRedirect()
    return ''
  }
}

export const consumeGuestLoginRedirect = (): string => {
  const target = readGuestLoginRedirect()
  clearGuestLoginRedirect()
  return target
}
