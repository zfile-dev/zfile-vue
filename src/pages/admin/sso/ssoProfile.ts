export type SsoProfileScalar = string | number | boolean | null

export type SsoProfileOption = {
  path: string
  value: SsoProfileScalar
}

export type SsoJsonLine = {
  id: number
  depth: number
  key: string | null
  kind: 'open' | 'close' | 'scalar'
  bracket?: string
  path?: string
  value?: SsoProfileScalar
  comma: boolean
}

const isContainer = (value: unknown): value is Record<string, unknown> | unknown[] =>
  value !== null && typeof value === 'object'

const normalizePath = (path: string) => path.trim().replace(/^\$\./, '')

export const flattenSsoProfile = (value: unknown, prefix = ''): SsoProfileOption[] => {
  if (!isContainer(value)) {
    return prefix ? [{ path: prefix, value: (value ?? null) as SsoProfileScalar }] : []
  }
  return Object.entries(value).flatMap(([key, child]) =>
    flattenSsoProfile(child, prefix ? `${prefix}.${key}` : key)
  )
}

export const resolveSsoProfilePath = (profile: unknown, path: string) => {
  const parts = normalizePath(path).split('.')
  let current: unknown = profile
  for (const part of parts) {
    if (!isContainer(current) || !(part in current)) return { found: false, value: undefined }
    current = (current as Record<string, unknown>)[part]
  }
  return { found: true, value: current }
}

export const formatSsoValue = (value: unknown) => {
  if (value === null || value === undefined) return 'null'
  if (value === '') return '空'
  return String(value)
}

export const buildSsoJsonLines = (profile: unknown) => {
  const lines: SsoJsonLine[] = []
  const walk = (value: unknown, path: string, key: string | null, depth: number, last: boolean) => {
    if (isContainer(value)) {
      const isArray = Array.isArray(value)
      const entries = Object.entries(value)
      lines.push({
        id: lines.length,
        depth,
        key,
        kind: 'open',
        bracket: isArray ? '[' : '{',
        comma: false,
      })
      entries.forEach(([childKey, child], index) =>
        walk(
          child,
          path ? `${path}.${childKey}` : childKey,
          isArray ? null : childKey,
          depth + 1,
          index === entries.length - 1
        )
      )
      lines.push({
        id: lines.length,
        depth,
        key: null,
        kind: 'close',
        bracket: isArray ? ']' : '}',
        comma: !last,
      })
      return
    }
    lines.push({
      id: lines.length,
      depth,
      key,
      kind: 'scalar',
      path,
      value: (value ?? null) as SsoProfileScalar,
      comma: !last,
    })
  }
  walk(profile, '', null, 0, true)
  return lines
}
