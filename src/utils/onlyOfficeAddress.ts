import { stripTrailingSlash } from '~/utils'

export function assessOnlyOfficeAddress(raw: string, required = false) {
  const normalized = raw
    .trim()
    .replace(
      /^(https?:\/\/[^/?#]+)([^?#]*)/i,
      (_address: string, origin: string, path: string) =>
        origin + stripTrailingSlash(path.replace(/\/{2,}/g, '/'))
    )
  const feedback = {
    normalized,
    level: 'ready' as 'empty' | 'error' | 'warning' | 'ready',
    message: '',
    hasSubpath: false,
  }
  const invalid = (message: string) => ({ ...feedback, level: 'error' as const, message })

  if (!normalized) {
    return {
      ...feedback,
      level: required ? ('error' as const) : ('empty' as const),
      message: required ? '请填写服务地址后再测试连接。' : '留空可关闭 OnlyOffice 服务。',
    }
  }
  const address = normalized.match(/^https?:\/\/([^/?#]*)([^?#]*)(\?[^#]*)?(#.*)?$/i)
  if (!address) return invalid('请使用包含 http:// 或 https:// 的完整地址。')

  const [, authority, path, query, fragment] = address
  const server = authority.match(/^(?:([^@]*)@)?(\[[^\]]+\]|[^:]+)(?::(\d*))?$/)
  if (!server) return invalid('地址格式不正确，请检查主机、端口或 IPv6 写法。')

  const [, credentials = '', host, port] = server
  const uriWithoutIpv6 = normalized.replace(authority, authority.replace(/\[[^\]]+\]/, 'host'))
  const hasControlCharacter = Array.from(normalized).some((character) => {
    const codePoint = character.charCodeAt(0)
    return codePoint <= 32 || (codePoint >= 127 && codePoint <= 159)
  })
  if (
    hasControlCharacter ||
    /[\s<>"{}|\\^`]/.test(normalized) ||
    /%(?![\da-f]{2})/i.test(uriWithoutIpv6) ||
    /[[\]]/.test(credentials + path) ||
    fragment?.slice(1).includes('#')
  ) {
    return invalid('地址包含非法字符，请检查空格、反斜杠或编码。')
  }
  if (port && Number(port) > 2147483647) {
    return invalid('端口格式不正确，请检查端口数字。')
  }

  if (host.startsWith('[')) {
    const literal = host.slice(1, -1)
    const [ipv6, scope, ...extraScopes] = literal.split('%')
    if (extraScopes.length || (scope !== undefined && !/^[\w.]+$/.test(scope))) {
      return invalid('IPv6 地址格式不正确，请检查方括号与区域标识。')
    }
    try {
      new URL(`http://[${ipv6}]`)
    } catch {
      return invalid('IPv6 地址格式不正确，请检查方括号与地址。')
    }
  } else {
    const labels = host.replace(/\.$/, '').split('.')
    const ipv4 =
      !host.endsWith('.') && labels.length === 4 && labels.every((label) => /^\d+$/.test(label))
    const validHost = ipv4
      ? labels.every((label) => Number(label) <= 255)
      : labels.every((label) => /^[a-z\d](?:[a-z\d-]*[a-z\d])?$/i.test(label)) &&
        (labels.length === 1 || /^[a-z]/i.test(labels[labels.length - 1]))
    if (!validHost) {
      return invalid('请填写有效的主机地址；中文域名请使用其 ASCII 域名。')
    }
  }

  if (query !== undefined || fragment !== undefined) {
    return {
      ...feedback,
      level: 'warning' as const,
      message: '地址中的查询参数或锚点（? 与 #）会被忽略或导致失败，请只填写服务地址。',
    }
  }
  return { ...feedback, hasSubpath: !!path && path !== '/' }
}

export function assessOnlyOfficeCallback(raw = '') {
  const address = assessOnlyOfficeAddress(raw || '')
  const { normalized, level, message } = address
  if (level === 'empty') return { normalized, error: '' }
  if (level === 'error') return { normalized, error: message }
  if (level === 'warning' || /^https?:\/\/[^/]*@/i.test(normalized)) {
    return { normalized, error: '安全回调地址不能包含凭据、查询参数或锚点。' }
  }
  const port = normalized.match(/^https?:\/\/(?:\[[^\]]+\]|[^/:]+):(\d*)(?:\/|$)/i)
  if (port && (Number(port[1]) < 1 || Number(port[1]) > 65535)) {
    return { normalized, error: '端口应为 1 到 65535 之间的整数。' }
  }
  return { normalized, error: '' }
}
