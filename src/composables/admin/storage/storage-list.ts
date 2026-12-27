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
import type { Router } from 'vue-router'
import type { StorageSourceAdminItem } from '~/types/admin/storage'

interface StorageOperatorCommand {
  operator: string
  storage: StorageSourceAdminItem
}

const searchKey = ref('')

const statusFilter = ref<'all' | 'enabled' | 'disabled'>('all')
const healthFilter = ref<'all' | 'normal' | 'abnormal'>('all')
const typeFilter = ref('all')

const { openDialog: openCopyStorageDialog } = useStorageCopy()

export default function useStorageList(router: Router, storageGridRef: Ref<HTMLElement | null>) {
  const toast = useToast()
  const storageList = ref<StorageSourceAdminItem[]>([])
  const pinyinIndexMap = ref<Map<StorageSourceAdminItem['id'], PinyinSearchIndex[]>>(new Map())
  const loading = ref(false)
  const loadError = ref('')
  const loaded = ref(false)
  let requestId = 0
  let sortableIns: ReturnType<typeof Sortable.create> | null = null

  const destroySortable = () => {
    sortableIns?.destroy()
    sortableIns = null
  }

  const openStorageEdit = (path: string) => {
    const guide = router.currentRoute.value.query.field === 'mountPath'
    router.push(guide ? { path, query: { field: 'mountPath' } } : path)
  }

  const addStorage = () => openStorageEdit('/admin/storage-edit')

  const editStorage = (row: StorageSourceAdminItem) =>
    openStorageEdit('/admin/storage-edit/' + row.id)

  const deleteStorage = async (row: StorageSourceAdminItem) => {
    const prefix = row.mountPath === '/' ? '/' : row.mountPath + '/'
    const hasNested =
      row.mountPath &&
      storageList.value.some((item) => item.id !== row.id && item.mountPath?.startsWith(prefix))
    const confirmed = await confirmAdminDelete({
      title: '删除存储源',
      message: `确定删除存储源「${row.name}」？该存储源的短链和用户授权将一并删除。${hasNested ? '下级挂载将保留原路径。' : ''}`,
    })
    if (!confirmed) return
    await deleteStorageReq(row.id)
    toast.success('删除成功')
    init()
  }

  const showFilterPage = (row: StorageSourceAdminItem) => {
    router.push('/admin/storage-filter/' + row.id)
  }

  const showReadmePage = (row: StorageSourceAdminItem) => {
    router.push('/admin/storage-readme/' + row.id)
  }

  const showPasswordPage = (row: StorageSourceAdminItem) => {
    router.push('/admin/storage-password/' + row.id)
  }

  const switchEnableStatus = (row: StorageSourceAdminItem) => {
    const actionText = row.enable ? '停用' : '启用'
    MessageBox.confirm(`确定${actionText}存储源「${row.name}」？`, `${actionText}存储源`, {
      confirmButtonText: actionText,
      cancelButtonText: '取消',
      type: 'warning',
      callback: (action: string) => {
        if (action === 'confirm') {
          const enableStatus = row.enable ? 'disable' : 'enable'
          switchEnableReq(row.id, enableStatus).then(
            () => {
              toast.success(actionText + '成功')
              init()
            },
            // 启用状态可能已提交，驱动初始化失败也需要同步列表。
            () => init()
          )
        }
      },
    })
  }

  const showPermissionPage = (row: StorageSourceAdminItem) => {
    router.push('/admin/storage-permission/' + row.id)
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

  let sortQueue = Promise.resolve()
  let confirmedOrder: StorageSourceAdminItem[] = []
  let sortVersion = 0

  const setSort = () => {
    destroySortable()
    const el = storageGridRef.value
    if (!el) {
      return
    }
    sortableIns = Sortable.create(el, {
      draggable: '[data-storage-sort-item]',
      delay: isMobile.value ? 300 : 0,
      disabled: isListFiltered.value || loading.value,
      onEnd: (e) => {
        if (isListFiltered.value || loading.value) return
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

        const version = ++sortVersion
        const order = storageList.value.slice()
        // 每次拖动保留独立快照，避免较慢的请求覆盖后续排序。
        sortQueue = sortQueue.then(async () => {
          try {
            await storageSortReq(order.map(({ id, orderNum }) => ({ id, orderNum })))
          } catch {
            if (version === sortVersion) {
              storageList.value = confirmedOrder.slice()
              init()
            }
            return
          }
          order.forEach((row, index) => (row.orderNum = index))
          confirmedOrder = order
          if (version === sortVersion) toast.success('调整排序成功')
        })
      },
    })
  }

  const buildPinyinIndexes = async (list: StorageSourceAdminItem[]) => {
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
        const labels = [item.name, item.mountPath, item.remark, item.type.description].filter(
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
    return sortQueue
      .then(() => loadStorageListReq())
      .then((response) => {
        if (current !== requestId) return
        if (!Array.isArray(response.data)) throw new Error('存储源列表响应格式不正确')
        storageList.value = response.data
        confirmedOrder = storageList.value.slice()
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

  const storageListSearchResult = computed<StorageSourceAdminItem[]>(() => {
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
      result = result.filter((item) => item.type.key === typeFilter.value)
    }

    if (searchKey.value !== '') {
      const keyword = searchKey.value.toLowerCase()
      const indexMap = pinyinIndexMap.value
      result = result.filter((item) => {
        if (item.name && item.name.toLowerCase().includes(keyword)) {
          return true
        }
        if (item.mountPath?.toLowerCase().includes(keyword)) return true
        if (item.remark && item.remark.toLowerCase().includes(keyword)) {
          return true
        }
        if (item.type.description.toLowerCase().includes(keyword)) {
          return true
        }
        if (item.type.key.toLowerCase().includes(keyword)) {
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
      if (item.type.key && !typeMap.has(item.type.key)) {
        typeMap.set(item.type.key, item.type.description || '')
      }
    })
    return Array.from(typeMap, ([key, description]) => ({ key, description }))
  })

  watch(storageGridRef, setSort, { flush: 'post' })
  watch(
    [isListFiltered, loading],
    ([filtered, busy]) => sortableIns?.option('disabled', filtered || busy),
    { flush: 'sync' }
  )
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
    switchEnableStatus,
  }
}
