export type ClientIpDeployMode = 'direct' | 'proxy' | 'cdnProxy' | 'cdn'

export const TRUST_ALL_PROXY_RULES = new Set(['0.0.0.0/0', '::/0', '0:0:0:0:0:0:0:0/0'])

export const PROXY_CLIENT_IP_HEADERS = 'X-Forwarded-For\nX-Real-IP'
export const CDN_CLIENT_IP_HEADERS = 'CF-Connecting-IP'

export const splitLines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)

const ipv4ToNumber = (ip: string): number | null => {
  const parts = ip.split('.')
  if (parts.length !== 4 || parts.some((part) => !/^\d{1,3}$/.test(part) || Number(part) > 255)) {
    return null
  }
  return parts.reduce((total, part) => total * 256 + Number(part), 0)
}

export const ipv4InCidr = (ip: string, cidr: string) => {
  const [base, prefix] = cidr.split('/')
  const ipValue = ipv4ToNumber(ip)
  const baseValue = ipv4ToNumber(base ?? '')
  const bits = prefix === undefined ? 32 : Number(prefix)
  if (ipValue === null || baseValue === null || !Number.isInteger(bits) || bits < 0 || bits > 32) {
    return false
  }
  const blockSize = 2 ** (32 - bits)
  return Math.floor(ipValue / blockSize) === Math.floor(baseValue / blockSize)
}

export type IpScope = 'loopback' | 'private' | 'public' | 'unknown'

export const ipScope = (ip: string | null | undefined): IpScope => {
  if (!ip) return 'unknown'
  const value = ip.toLowerCase()
  if (value.includes(':')) {
    if (value === '::1' || value === '0:0:0:0:0:0:0:1') return 'loopback'
    if (/^f[cd]/.test(value) || value.startsWith('fe80')) return 'private'
    return 'public'
  }
  if (ipv4InCidr(value, '127.0.0.0/8')) return 'loopback'
  if (
    ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '100.64.0.0/10', '169.254.0.0/16'].some(
      (cidr) => ipv4InCidr(value, cidr)
    )
  ) {
    return 'private'
  }
  return ipv4ToNumber(value) === null ? 'unknown' : 'public'
}

export const IP_SCOPE_LABEL: Record<IpScope, string> = {
  loopback: '本机',
  private: '内网',
  public: '公网',
  unknown: '',
}
