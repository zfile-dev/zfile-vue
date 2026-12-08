import { removeDuplicateSeparator } from '~/utils'

export function useShareDisplay() {
  const getSharePath = (item: any) => removeDuplicateSeparator(item.sharePath || '/')

  const derivePathName = (item: any) => {
    const path = getSharePath(item)
    if (path === '/') {
      return item.shareKey
    }
    const segments = path.split('/').filter(Boolean)
    return segments.length ? segments[segments.length - 1] : path
  }

  const displayName = (item: any) => {
    if (Array.isArray(item.shareEntries) && item.shareEntries.length === 1) {
      return item.shareEntries[0]?.name
    }
    if (Array.isArray(item.shareEntries) && item.shareEntries.length > 1) {
      return `${item.shareEntries[0]?.name} 等 ${item.shareEntries.length} 项`
    }
    return derivePathName(item)
  }

  return {
    getSharePath,
    displayName,
  }
}
