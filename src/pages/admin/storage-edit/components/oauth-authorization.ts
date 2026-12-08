import type { OAuthAuthorization, OAuthTokens } from '~/types/admin/storage-oauth'

export const oauthProviders: Record<
  string,
  { name: string; callbackPath: string; resultName: string }
> = {
  onedrive: {
    name: 'OneDrive 国际版',
    callbackPath: '/onedrive/callback',
    resultName: 'OneDrive 国际版',
  },
  'onedrive-china': {
    name: 'OneDrive 世纪互联',
    callbackPath: '/onedrive/china-callback',
    resultName: 'OneDrive 世纪互联',
  },
  sharepoint: {
    name: 'SharePoint 国际版',
    callbackPath: '/onedrive/callback',
    resultName: 'OneDrive 国际版',
  },
  'sharepoint-china': {
    name: 'SharePoint 世纪互联',
    callbackPath: '/onedrive/china-callback',
    resultName: 'OneDrive 世纪互联',
  },
  'google-drive': {
    name: 'Google Drive',
    callbackPath: '/gd/callback',
    resultName: 'Google Drive',
  },
  'baidu-netdisk': { name: '百度网盘', callbackPath: '', resultName: '百度网盘' },
}

export interface OAuthResultCheck {
  value: string
  checks: { label: string; ok: boolean }[]
  error: string
}

export function checkOAuthResult(
  raw: string,
  baidu: boolean,
  session?: OAuthAuthorization
): OAuthResultCheck {
  const value = raw.trim()
  const result: OAuthResultCheck = { value, checks: [], error: '' }
  if (!value) return result
  if (baidu) {
    if (!/^[A-Za-z0-9]+$/.test(value))
      result.error = '请复制百度结果页中的授权码，只粘贴字母和数字。'
    else result.checks = [{ label: '格式检查通过', ok: true }]
    return result
  }
  if (!session) return { ...result, error: '请先打开授权页面，再粘贴本次回调地址。' }
  let actual: URL
  try {
    actual = new URL(/^https?:\/\//i.test(value) ? value : `http://${value}`)
  } catch {
    return { ...result, error: '无法识别地址，请复制浏览器地址栏中的完整 URL。' }
  }
  const expected = new URL(session.redirectUri)
  const code = actual.searchParams.get('code')
  const stateMatches = actual.searchParams.get('state') === session.state
  const addressMatches =
    actual.origin === expected.origin &&
    actual.pathname === expected.pathname &&
    !actual.username &&
    !actual.password &&
    !actual.hash &&
    [...expected.searchParams].every(([key, val]) => actual.searchParams.get(key) === val)
  result.value = actual.href
  result.checks = [
    { label: code ? '包含授权码' : '缺少授权码', ok: !!code },
    { label: stateMatches ? '属于本次授权' : '不是本次授权', ok: stateMatches },
    { label: addressMatches ? '回调地址一致' : '回调地址不符', ok: !!addressMatches },
  ]
  if (actual.searchParams.has('error'))
    result.error =
      actual.searchParams.get('error') === 'access_denied'
        ? '授权已取消，请重新打开授权页并同意授权。'
        : `授权失败：${actual.searchParams.get('error')}`
  else if (['code', 'state'].some((key) => actual.searchParams.getAll(key).length !== 1))
    result.error = '回调地址须包含唯一的 code 和 state，请重新复制完整地址。'
  else if (!code) result.error = '地址中缺少 code，请复制授权完成后的地址。'
  else if (!stateMatches) result.error = '这不是本次授权的结果，请从上方授权页重新复制地址。'
  else if (!addressMatches) result.error = '回调地址与本次配置不一致，请检查应用中登记的地址。'
  return result
}

export function validateOAuthTokens(access: string, refresh: string): string {
  if (!access.trim() || !refresh.trim()) return '请同时填写访问令牌和刷新令牌。'
  if ([access, refresh].some((value) => /^[*•\s]+$/.test(value)))
    return '请填写完整令牌，不能使用已隐藏的占位内容。'
  return ''
}

export function parseOAuthTokens(raw: string): OAuthTokens {
  const data: unknown = JSON.parse(raw)
  if (!data || typeof data !== 'object') throw new Error('请粘贴完整的授权结果 JSON。')
  const value = data as Record<string, unknown>
  if (typeof value.accessToken !== 'string' || typeof value.refreshToken !== 'string')
    throw new Error('授权结果应包含 accessToken 和 refreshToken。')
  const error = validateOAuthTokens(value.accessToken, value.refreshToken)
  if (error) throw new Error(error)
  if (
    value.expiresAt != null &&
    (!Number.isInteger(value.expiresAt) || Number(value.expiresAt) <= 0)
  )
    throw new Error('expiresAt 应为有效的 Unix 秒时间戳。')
  return {
    accessToken: value.accessToken.trim(),
    refreshToken: value.refreshToken.trim(),
    expiresIn: value.expiresAt == null ? null : Number(value.expiresAt),
  }
}
