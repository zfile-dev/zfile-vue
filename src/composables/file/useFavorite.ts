import { demoSite } from '~/api/home/site-config'
import { demoFavoriteId } from '~/api/home/demo-favorite'
import { concatPath } from '~/utils'
import useFavoriteStore from '~/stores/favorite'
import useRouterData from '~/composables/useRouterData'
import useStorageConfigStore from '~/stores/storage-config'
import type { FavoriteFileType } from '~/api/home/favorite'

interface FavoriteRow {
  name?: string
  path?: string
  type?: string
  favoriteId?: number | null
  favorited?: boolean | null
}

// 多个视图共用同一把锁，避免对同一收藏并发添加和移除。
const inflightFavoriteKeys = new Set<string>()

export default function useFavorite() {
  const toast = useToast()
  const favoriteStore = useFavoriteStore()
  const storageConfigStore = useStorageConfigStore()
  const { storageKey } = useRouterData()

  const isLogin = computed(() => Boolean(storageConfigStore.loginInfo.isLogin))

  // 收藏路径相对于用户根目录，保留原始文件名以便服务端校验。
  const getRowFullPath = (row?: FavoriteRow | null): string => {
    if (!row) {
      return ''
    }
    return concatPath(row.path || '/', row.name || '')
  }

  const canFavorite = (row?: FavoriteRow | null): boolean => {
    if (!row || !isLogin.value || !storageKey.value) {
      return false
    }
    return row.type === 'FILE' || row.type === 'FOLDER'
  }

  const getFavoriteId = (row?: FavoriteRow | null) =>
    demoSite.value ? demoFavoriteId(storageKey.value || '', getRowFullPath(row)) : row?.favoriteId

  const isRowFavorited = (row?: FavoriteRow | null): boolean =>
    getFavoriteId(row) != null || (!demoSite.value && Boolean(row?.favorited))

  const toggleFavorite = async (row?: FavoriteRow | null) => {
    if (!row || !canFavorite(row)) {
      return
    }
    const key = storageKey.value as string
    const fullPath = getRowFullPath(row)
    const guardKey = `${key}\u0000${fullPath}`
    if (inflightFavoriteKeys.has(guardKey)) {
      return
    }
    inflightFavoriteKeys.add(guardKey)
    const favorited = isRowFavorited(row)
    try {
      if (favorited) {
        const id = getFavoriteId(row)
        if (id == null) {
          throw new Error('收藏状态缺少收藏 ID')
        }
        await favoriteStore.removeFavorite(id)
        row.favoriteId = null
        row.favorited = false
        toast.success('已取消收藏')
      } else {
        const favoriteId = await favoriteStore.addFavorite({
          storageKey: key,
          fullPath,
          fileName: row.name || '',
          fileType: row.type as FavoriteFileType,
        })
        if (favoriteId == null) {
          throw new Error('添加收藏未返回收藏 ID')
        }
        row.favoriteId = favoriteId
        row.favorited = true
        toast.success('已收藏')
      }
    } catch (e) {
      toast.error(favorited ? '取消收藏失败' : '收藏失败')
    } finally {
      inflightFavoriteKeys.delete(guardKey)
    }
  }

  return {
    isLogin,
    canFavorite,
    getRowFullPath,
    isRowFavorited,
    toggleFavorite,
  }
}
