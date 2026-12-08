import type { MaybeRefOrGetter } from 'vue'
import type { PermissionNotice } from '~/types/permission-selector'

const SEARCH_PERMISSION = 'search'

interface SearchNoticeStorage {
  storageSourceId: number | string
  storageSourceName?: string
  storageSearchEnable?: boolean
}

export default function useSearchPermissionNotices(
  storages: MaybeRefOrGetter<SearchNoticeStorage[]>
) {
  const { proAuthorized } = useEdition()
  const router = useRouter()

  const settingHref = (storage: SearchNoticeStorage) =>
    router.resolve({
      path: `/admin/storage-edit/${storage.storageSourceId}`,
      query: { field: 'searchEnable' },
    }).href

  const buildSearchNotice = (list: SearchNoticeStorage[]): PermissionNotice | null => {
    const disabled = list.filter((storage) => storage.storageSearchEnable === false)
    if (disabled.length === 0) return null
    const links = disabled.map((storage) => ({
      text: storage.storageSourceName || String(storage.storageSourceId),
      href: settingHref(storage),
    }))
    if (list.length === 1) {
      return {
        label: '未生效',
        tip: '该存储源未开启搜索功能，搜索权限不会生效，点击前往存储源设置开启',
        links,
      }
    }
    if (disabled.length === 1) {
      return {
        label: '1 个存储源未生效',
        tip: `${links[0].text} 未开启搜索功能，搜索权限在该存储源上不会生效，点击前往存储源设置开启`,
        links,
      }
    }
    return {
      label: `${disabled.length} 个存储源未生效`,
      tip: '以下存储源未开启搜索功能，搜索权限在这些存储源上不会生效，点击名称前往存储源设置开启：',
      links,
    }
  }

  return computed<Record<string, PermissionNotice>>(() => {
    const notices: Record<string, PermissionNotice> = {}
    const notice = proAuthorized.value ? buildSearchNotice(toValue(storages)) : null
    if (notice) notices[SEARCH_PERMISSION] = notice
    return notices
  })
}
