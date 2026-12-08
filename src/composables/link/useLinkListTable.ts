import { computed, onScopeDispose, reactive, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { getErrorMessage } from '~/utils/http-error'
import { useElementSize } from '@vueuse/core'
import type ElTablePlus from '~/components/table/ElTablePlus.vue'
import { resolveUserVisiblePaths } from '~/utils/user-visible-path'
import useGlobalConfigStore from '~/stores/global-config'
import useStorageConfigStore from '~/stores/storage-config'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import type {
  LinkListFilters,
  LinkListQueryParams,
  LinkListRow,
  LinkListTableEmit,
  LinkListTableProps,
  StorageOption,
} from '~/types/link-list-table'

export const LINK_STATUS_OPTIONS = [
  { label: '全部', value: 'all' },
  { label: '有效', value: 'active' },
  { label: '已过期', value: 'expired' },
]

export const optionLabel = (options: { label: string; value: string }[], value: unknown) =>
  options.find((option) => option.value === value)?.label ?? String(value)

export const useLinkListFilterFields = (storageOptions: Ref<StorageOption[]>) =>
  computed<AdminTableFilterField[]>(() => [
    {
      prop: 'storageKey',
      label: '存储源',
      format: (value) =>
        storageOptions.value.find((item) => item.key === value)?.name ?? String(value),
    },
    {
      prop: 'status',
      label: '状态',
      empty: 'all',
      format: (value) => optionLabel(LINK_STATUS_OPTIONS, value),
    },
    { prop: 'createDate', label: '创建时间' },
  ])

export interface LinkListTableOptions<Raw, Row extends LinkListRow, Extra extends object> {
  fetcher: (_params: LinkListQueryParams) => Promise<ApiResponse<Raw[]>>
  normalize: (_item: Raw) => Row
  pathField: keyof Row & string
  extraFilters?: Extra
  extraParams?: (_filters: LinkListFilters & Extra) => Record<string, unknown>
  requireLogin?: boolean
}

export interface FetchListOptions {
  resetPage?: boolean
}

export const useLinkListTable = <
  Raw,
  Row extends LinkListRow,
  Extra extends object = Record<never, never>,
>(
  props: LinkListTableProps,
  emit: LinkListTableEmit,
  options: LinkListTableOptions<Raw, Row, Extra>
) => {
  const globalConfigStore = useGlobalConfigStore()
  const storageConfigStore = useStorageConfigStore()

  const isAdminMode = computed(() => props.mode === 'admin')
  const canManage = computed(() => Boolean(storageConfigStore.loginInfo.isLogin))
  const tableSize = computed(() =>
    isAdminMode.value ? globalConfigStore.adminTable.size : undefined
  )
  const tableWrapperRef = ref<HTMLElement>()
  const { height: wrapperHeight } = useElementSize(tableWrapperRef)
  const tableHeight = computed(() =>
    props.embeddedInDialog && wrapperHeight.value > 0 ? wrapperHeight.value : undefined
  )
  const tableMaxHeight = computed(() => (props.embeddedInDialog ? undefined : '500px'))
  const storageOptions = computed(() => props.storageList ?? [])
  const shouldAutoFetch = computed(() => props.autoFetch !== false)

  const loading = ref(false)
  const firstLoadCompleted = ref(false)
  const loadError = ref('')
  let requestId = 0

  onScopeDispose(() => {
    requestId += 1
  })
  const emitStatus = () => {
    emit('status-change', {
      loading: loading.value,
      firstLoadCompleted: firstLoadCompleted.value,
    })
  }

  const list = ref<Row[]>([]) as Ref<Row[]>
  const tableRef = ref<InstanceType<typeof ElTablePlus>>()
  const pagination = reactive({
    page: 1,
    limit: 10,
    total: 0,
  })
  const extraDefaults = { ...(options.extraFilters ?? ({} as Extra)) }
  const filters = reactive({
    keyword: '',
    status: 'all',
    storageKey: '',
    createDate: [] as string[],
    ...extraDefaults,
  }) as LinkListFilters & Extra

  const extraParams = (): Record<string, unknown> => options.extraParams?.(filters) ?? {}

  const resetFilters = ({ preserveStorage = false } = {}) => {
    Object.assign(filters, { keyword: '', status: 'all', createDate: [] }, extraDefaults)
    if (!preserveStorage) {
      filters.storageKey = ''
    }
    pagination.page = 1
  }

  const applyActiveStorageKey = () => {
    if (props.activeStorageKey) {
      filters.storageKey = props.activeStorageKey
    }
  }

  const buildQueryParams = (): LinkListQueryParams => {
    const params: LinkListQueryParams = {
      page: pagination.page,
      limit: pagination.limit,
      status: filters.status,
      ...extraParams(),
    }
    if (filters.keyword) {
      params.keyword = filters.keyword
    }
    if (filters.storageKey) {
      params.storageKey = filters.storageKey
    }
    const [start, end] = filters.createDate.length === 2 ? filters.createDate : []
    if (start) {
      params.createDateStart = start
    }
    if (end) {
      params.createDateEnd = end
    }
    return params
  }

  const clearList = () => {
    list.value = []
    pagination.total = 0
    emit('total-change', 0)
  }

  const fetchList = ({ resetPage = false }: FetchListOptions = {}): Promise<void> => {
    if (!props.active) {
      return Promise.resolve()
    }
    const currentRequest = ++requestId
    loadError.value = ''
    if (options.requireLogin && !canManage.value) {
      clearList()
      loading.value = false
      firstLoadCompleted.value = true
      emitStatus()
      return Promise.resolve()
    }

    if (resetPage) {
      pagination.page = 1
    }
    loading.value = true
    emitStatus()

    return options
      .fetcher(buildQueryParams())
      .then(async (res) => {
        if (currentRequest !== requestId) return
        const records = Array.isArray(res.data) ? res.data : []
        const total = Number(res.dataCount ?? 0)

        if (records.length === 0 && total > 0 && pagination.page > 1) {
          pagination.page = Math.max(1, pagination.page - 1)
          return fetchList()
        }

        const rows = records.map(options.normalize)
        const visibleRows = isAdminMode.value
          ? rows
          : await resolveUserVisiblePaths(rows, options.pathField)
        if (currentRequest !== requestId) return
        list.value = visibleRows
        pagination.total = total
        firstLoadCompleted.value = true
        emit('total-change', total)
      })
      .catch((error) => {
        if (currentRequest === requestId) loadError.value = getErrorMessage(error, '列表请求失败')
        throw error
      })
      .finally(() => {
        if (currentRequest !== requestId) return
        loading.value = false
        emitStatus()
      })
  }

  const applyFilters = (patch: Partial<LinkListFilters & Extra>) => {
    Object.assign(filters, patch)
    return fetchList({ resetPage: true })
  }

  watch(
    () => props.activeStorageKey,
    (value) => {
      if (!isAdminMode.value && props.active) {
        filters.storageKey = value || ''
      }
    }
  )

  watch(
    () => props.active,
    (show) => {
      if (show) {
        resetFilters({ preserveStorage: !isAdminMode.value })
        if (!isAdminMode.value) {
          applyActiveStorageKey()
        }
        if (shouldAutoFetch.value || !firstLoadCompleted.value) {
          return fetchList({ resetPage: true }).catch((error) => {
            console.error('[link-list] 加载列表失败', error)
          })
        }
      } else {
        requestId += 1
        loadError.value = ''
        loading.value = false
        resetFilters()
        clearList()
        firstLoadCompleted.value = false
        emitStatus()
      }
    },
    { immediate: true }
  )

  const getSelectionRows = (): Row[] => (tableRef.value?.getSelectionRows() ?? []) as Row[]

  return {
    globalConfigStore,
    isAdminMode,
    canManage,
    tableSize,
    tableWrapperRef,
    tableHeight,
    tableMaxHeight,
    storageOptions,
    loading,
    loadError,
    firstLoadCompleted,
    list,
    tableRef,
    pagination,
    filters,
    resetFilters,
    buildQueryParams,
    fetchList,
    applyFilters,
    getSelectionRows,
  }
}
