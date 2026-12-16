import {
  deleteStorageReq,
  loadStorageListReq,
  storageSortReq,
  switchEnableReq,
} from '~/api/admin/admin-storage'
import { getErrorMessage } from '~/utils/http-error'
import Sortable from 'sortablejs'
import { isMobile } from '~/utils'
import { confirmAdminDelete } from '~/composables/admin/useAdminBatchDelete'
import useStorageCopy from '~/composables/admin/storage/storage-copy'
import MessageBox from '~/components/messageBox/messageBox'
import {
  buildPinyinSearchIndex,
  isPinyinMatch,
  type PinyinSearchIndex,
} from '~/composables/usePinyinSelectFilter'
import type { Ref } from 'vue'

interface RouterLike {
  push: (_path: string) => void
}

interface StorageTypeInfo {
  key: string
  description: string
}

interface StorageStatusInfo {
  success?: boolean
  msg?: string
  lastRefreshTime?: string
  expiredAt?: string | null
}

interface StorageItem {
  id: string | number
  enable: boolean
  key: string
  name?: string
  remark?: string | null
  type: StorageTypeInfo
  refreshTokenInfo?: StorageStatusInfo | null
  initializationInfo?: StorageStatusInfo | null
  [key: string]: unknown
}

interface StorageOperatorCommand {
  operator: string
  storage: StorageItem
}

interface StorageListResponse {
  data?: StorageItem[]
}

interface SortableEventPayload {
  oldIndex?: number
  newIndex?: number
}

interface SortableInstance {
  destroy: () => void
  option: (name: 'disabled', value: boolean) => void
}

const cacheManageVisible = ref(false)
const currentCacheManageId = ref<string | number | undefined>(undefined)

const searchKey = ref('')

const statusFilter = ref<'all' | 'enabled' | 'disabled'>('all')
const healthFilter = ref<'all' | 'normal' | 'abnormal'>('all')
const typeFilter = ref('all')

const { openDialog: openCopyStorageDialog } = useStorageCopy()

export default function useStorageList(
  router: RouterLike,
  storageGridRef: Ref<HTMLElement | null>
) {
  const toast = useToast()
  const storageList = ref<StorageItem[]>([])
  const pinyinIndexMap = ref<Map<StorageItem['id'], PinyinSearchIndex[]>>(new Map())
  const loading = ref(false)
  const loadError = ref('')
  const loaded = ref(false)
  let requestId = 0
  let sortableIns: SortableInstance | null = null

  const destroySortable = () => {
    sortableIns?.destroy()
    sortableIns = null
  }

  const addStorage = () => {
    router.push('/admin/storage-edit')
  }

  const editStorage = (row: StorageItem) => {
    router.push('/admin/storage-edit/' + row.id)
  }

  const deleteStorage = async (row: StorageItem) => {
    const confirmed = await confirmAdminDelete({
      title: '删除存储源',
      message: `确定删除存储源「${row.name}」？该存储源的短链和用户授权将一并删除。`,
    })
    if (!confirmed) return
    await deleteStorageReq(row.id)
    toast.success('删除成功')
    init()
  }

  const handleClose = (done: () => void) => {
    MessageBox.confirm('是否确认关闭？关闭后填写的数据不会保留。', {
      type: 'warning',
    })
      .then(() => {
        done()
      })
      .catch(() => {})
  }

  const showFilterPage = (row: StorageItem) => {
    router.push('/admin/storage-filter/' + row.id)
  }

  const showReadmePage = (row: StorageItem) => {
    router.push('/admin/storage-readme/' + row.id)
  }

  const showPasswordPage = (row: StorageItem) => {
    router.push('/admin/storage-password/' + row.id)
  }

  const switchEnableStatus = (row: StorageItem) => {
    const actionText = row.enable ? '停用' : '启用'
    MessageBox.confirm(`确定${actionText}存储源「${row.name}」？`, `${actionText}存储源`, {
      confirmButtonText: actionText,
      cancelButtonText: '取消',
      type: 'warning',
      callback: (action: string) => {
        if (action === 'confirm') {
          const enableStatus = row.enable ? 'disable' : 'enable'
          switchEnableReq(row.id, enableStatus).then(() => {
            toast.success((row.enable ? '停用' : '启用') + '成功')
            row.enable = !row.enable
          })
        }
      },
    })
  }

  const showPermissionPage = (row: StorageItem) => {
    router.push('/admin/storage-permission/' + row.id)
  }

  const cacheManage = (row: StorageItem) => {
    currentCacheManageId.value = row.id
    cacheManageVisible.value = true
  }

  const handleOperator = (command: StorageOperatorCommand) => {
    switch (command.operator) {
      case 'edit':
        editStorage(command.storage)
        break
      case 'enable':
        switchEnableStatus(command.storage)
        break
      case 'readmeManager':
        showReadmePage(command.storage)
        break
      case 'cacheManager':
        cacheManage(command.storage)
        break
      case 'filterManager':
        showFilterPage(command.storage)
        break
      case 'pwdManager':
        showPasswordPage(command.storage)
        break
      case 'delete':
        deleteStorage(command.storage)
        break
      case 'permissionManager':
        showPermissionPage(command.storage)
        break
      case 'copy':
        openCopyStorageDialog(command.storage)
        break
    }
  }

  const setSort = () => {
    destroySortable()
    const el = storageGridRef.value
    if (!el) {
      return
    }
    sortableIns = Sortable.create(el, {
      draggable: '[data-storage-sort-item]',
      delay: isMobile.value ? 300 : 0,
      disabled: isListFiltered.value,
      onEnd: (e: SortableEventPayload) => {
        if (isListFiltered.value) return
        const oldIndex = e.oldIndex ?? -1
        const newIndex = e.newIndex ?? -1
        if (oldIndex < 0 || newIndex < 0 || oldIndex === newIndex) {
          return
        }

        const currRow = storageList.value.splice(oldIndex, 1)[0]
        if (!currRow) {
          return
        }
        storageList.value.splice(newIndex, 0, currRow)

        storageSortReq(storageList.value).then(() => {
          toast.success('调整排序成功')
        })
      },
    }) as SortableInstance
  }

  const buildPinyinIndexes = async (list: StorageItem[]) => {
    const indexCache = new Map<string, Promise<PinyinSearchIndex>>()
    const getIndex = (label: string) => {
      let cached = indexCache.get(label)
      if (!cached) {
        cached = buildPinyinSearchIndex(label)
        indexCache.set(label, cached)
      }
      return cached
    }

    const entries = await Promise.all(
      list.map(async (item) => {
        const labels = [item.name, item.remark, item.type?.description].filter(
          (label): label is string => Boolean(label)
        )
        const indexes = await Promise.all(labels.map(getIndex))
        return [item.id, indexes] as const
      })
    )
    if (storageList.value === list) pinyinIndexMap.value = new Map(entries)
  }

  const init = () => {
    const current = ++requestId
    loading.value = true
    loadStorageListReq({} as Record<string, never>)
      .then((response: StorageListResponse) => {
        if (current !== requestId) return
        if (!Array.isArray(response.data)) throw new Error('存储源列表响应格式不正确')
        storageList.value = response.data
        loaded.value = true
        loadError.value = ''
        buildPinyinIndexes(storageList.value)
      })
      .catch((error) => {
        if (current === requestId) loadError.value = getErrorMessage(error, '存储源列表请求失败')
      })
      .finally(() => {
        if (current === requestId) loading.value = false
      })
  }

  const abnormalCount = computed(
    () =>
      storageList.value.filter(
        (item) =>
          item.refreshTokenInfo?.success === false || item.initializationInfo?.success === false
      ).length
  )

  const isListFiltered = computed(
    () =>
      statusFilter.value !== 'all' ||
      healthFilter.value !== 'all' ||
      typeFilter.value !== 'all' ||
      searchKey.value !== ''
  )

  const storageListSearchResult = computed<StorageItem[]>(() => {
    let result = storageList.value

    if (statusFilter.value === 'enabled') {
      result = result.filter((item) => item.enable)
    } else if (statusFilter.value === 'disabled') {
      result = result.filter((item) => !item.enable)
    }

    if (healthFilter.value === 'normal') {
      result = result.filter((item) => {
        const tokenOk = item.refreshTokenInfo?.success !== false
        const initOk = item.initializationInfo?.success !== false
        return tokenOk && initOk
      })
    } else if (healthFilter.value === 'abnormal') {
      result = result.filter((item) => {
        const tokenFail = item.refreshTokenInfo?.success === false
        const initFail = item.initializationInfo?.success === false
        return tokenFail || initFail
      })
    }

    if (typeFilter.value !== 'all') {
      result = result.filter((item) => item.type?.key === typeFilter.value)
    }

    if (searchKey.value !== '') {
      const keyword = searchKey.value.toLowerCase()
      const indexMap = pinyinIndexMap.value
      result = result.filter((item) => {
        if (item.name && item.name.toLowerCase().includes(keyword)) {
          return true
        }
        if (item.remark && item.remark.toLowerCase().includes(keyword)) {
          return true
        }
        if (item.type?.description?.toLowerCase().includes(keyword)) {
          return true
        }
        if (item.type?.key?.toLowerCase().includes(keyword)) {
          return true
        }
        const indexes = indexMap.get(item.id)
        if (indexes?.some((index) => isPinyinMatch(keyword, index))) {
          return true
        }
        return false
      })
    }

    return result
  })

  const storageTypeOptions = computed(() => {
    const typeMap = new Map<string, string>()
    storageList.value.forEach((item) => {
      if (item.type?.key && !typeMap.has(item.type.key)) {
        typeMap.set(item.type.key, item.type.description || '')
      }
    })
    return Array.from(typeMap, ([key, description]) => ({ key, description }))
  })

  watch(storageGridRef, setSort, { flush: 'post' })
  watch(isListFiltered, (filtered) => sortableIns?.option('disabled', filtered), { flush: 'sync' })
  onBeforeUnmount(destroySortable)

  return {
    init,
    loaded,
    loadError,
    loading,
    storageList,
    searchKey,
    statusFilter,
    healthFilter,
    typeFilter,
    storageListSearchResult,
    isListFiltered,
    abnormalCount,
    storageTypeOptions,
    handleOperator,
    addStorage,
    editStorage,
    deleteStorage,
    handleClose,
    showFilterPage,
    showReadmePage,
    showPasswordPage,
    switchEnableStatus,
    cacheManageVisible,
    currentCacheManageId,
    cacheManage,
  }
}
