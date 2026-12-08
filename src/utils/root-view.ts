export type RootViewMode = 'all' | 'first' | 'mixed'

interface RouteSceneLike {
  meta?: {
    guestScene?: unknown
  }
}

/** 收藏等独立页也使用文件布局，不能只用布局或空 storageKey 判断首页。 */
export const isFileHomeRoute = (route: RouteSceneLike | null | undefined): boolean =>
  route?.meta?.guestScene === 'fileHome'

export const shouldShowStorageRoot = (
  mode: RootViewMode | string | null | undefined,
  storageCount: number
): boolean => {
  if (mode === 'first') {
    return false
  }
  if (mode === 'mixed') {
    return storageCount !== 1
  }
  return true
}
