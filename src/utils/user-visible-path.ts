import { loadUserRootPathReq } from '~/api/home/home'
import { normalizeAbsolutePath } from '~/utils'

type UserPathRecord = Record<string, unknown> & {
  storageKey?: string
}

export const toUserVisiblePath = (path: string, userRootPath: string) => {
  if (!path || !userRootPath) {
    return '/'
  }

  const normalizedPath = normalizeAbsolutePath(path)
  const normalizedRootPath = normalizeAbsolutePath(userRootPath)
  if (normalizedRootPath === '/') {
    return normalizedPath
  }
  if (normalizedPath === normalizedRootPath) {
    return '/'
  }
  if (normalizedPath.startsWith(`${normalizedRootPath}/`)) {
    return normalizedPath.slice(normalizedRootPath.length)
  }

  return '/'
}

/** 根目录查询失败或路径已不属于当前用户根目录时，不回退展示原始路径。 */
export const resolveUserVisiblePaths = async <T extends UserPathRecord>(
  records: T[],
  pathField: keyof T
): Promise<T[]> => {
  const storageKeys = [
    ...new Set(
      records.map((record) => record.storageKey).filter((key): key is string => Boolean(key))
    ),
  ]
  const rootPathEntries = await Promise.all(
    storageKeys.map(async (storageKey) => {
      try {
        const response = await loadUserRootPathReq(storageKey)
        return [storageKey, typeof response.data === 'string' ? response.data : ''] as const
      } catch {
        return [storageKey, ''] as const
      }
    })
  )
  const rootPathMap = new Map(rootPathEntries)

  return records.map((record) => {
    const storageKey = record.storageKey
    const path = record[pathField]
    return {
      ...record,
      [pathField]: toUserVisiblePath(
        typeof path === 'string' ? path : '',
        storageKey ? rootPathMap.get(storageKey) || '' : ''
      ),
    } as T
  })
}
