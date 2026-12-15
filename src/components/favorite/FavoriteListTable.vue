<template>
  <AdminTablePageLayout
    class="favorite-list-table"
    :embedded="embeddedInDialog"
    :show-tools="false"
    :show-pagination="!loadError && total > 0"
  >
    <template #search>
      <AdminTableFilterBar
        :values="filters"
        :fields="filterFields"
        keyword-prop="keyword"
        keyword-placeholder="搜索文件名或路径"
        :loading="loading"
        @apply="applyFilters"
      >
        <template #filters="{ draft }">
          <el-form-item label="存储源">
            <ZPinyinSelect v-model="draft.storageKey" clearable filterable placeholder="全部存储源">
              <el-option
                v-for="storage in storageList"
                :key="storage.key"
                :label="storage.name"
                :value="storage.key"
              >
                <div class="flex justify-between gap-6">
                  <span class="truncate">{{ storage.name }}</span>
                  <span class="tabular-nums text-placeholder">{{ storage.count }}</span>
                </div>
              </el-option>
            </ZPinyinSelect>
          </el-form-item>
          <el-form-item label="类型">
            <el-select v-model="draft.fileType">
              <el-option
                v-for="option in FILE_TYPE_OPTIONS"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
          </el-form-item>
        </template>

        <template #tools>
          <el-button
            :icon="ArchiveBoxXMarkIcon"
            :loading="clearing"
            :disabled="removingId !== null"
            @click="onClearInvalid"
          >
            清理失效收藏
          </el-button>
        </template>
      </AdminTableFilterBar>
    </template>

    <div ref="tableWrapperRef" class="favorite-list-table__body">
      <AdminTableSkeleton
        v-if="!firstLoadCompleted"
        :rows="embeddedInDialog ? 6 : 8"
        :row-height="59"
        :header-height="40"
        :columns="SKELETON_COLUMNS"
      />
      <el-table
        v-else
        v-loading="loading"
        :data="records"
        row-key="id"
        :height="tableHeight"
        :default-sort="DEFAULT_SORT"
        :row-class-name="rowClassName"
        data-testid="favorite-list"
        @row-click="openFavorite"
        @sort-change="onSortChange"
      >
        <template #empty>
          <ZEmptyState v-if="loadError" illustration="error" compact label="收藏加载失败">
            <el-button @click="loadList">重新加载</el-button>
          </ZEmptyState>
          <ZEmptyState v-else-if="hasFilters" illustration="filter" compact :label="emptyLabel" />
          <ZEmptyState
            v-else
            illustration="star"
            label="还没有收藏"
            description="在文件列表里点文件右侧的星标，常用文件会汇集到这里。"
          />
        </template>
        <el-table-column label="名称" prop="fileName" sortable="custom" min-width="300">
          <template #default="{ row }">
            <AdminFileCell
              :path="row.fullPath"
              :name="row.fileName"
              :folder="row.fileType === 'FOLDER'"
            >
              <template #tools>
                <span class="zf-admin-cell-tools">
                  <el-tooltip :content="openLabel(row)" placement="top" :show-after="200">
                    <button
                      type="button"
                      class="zf-icon-btn zf-admin-cell-tool"
                      :aria-label="`${openLabel(row)}：${row.fileName}`"
                      data-testid="favorite-open"
                      @click.stop="openFavorite(row)"
                    >
                      <FolderOpenIcon v-if="row.fileType === 'FOLDER'" aria-hidden="true" />
                      <MapPinIcon v-else aria-hidden="true" />
                    </button>
                  </el-tooltip>
                </span>
              </template>
              <template #sub>
                <template v-if="!row.valid">
                  <span class="text-danger">已失效</span>
                  <span aria-hidden="true"> · </span>
                </template>
                {{ directoryOf(row) }}
              </template>
            </AdminFileCell>
          </template>
        </el-table-column>
        <el-table-column label="存储源" prop="storageName" sortable="custom" min-width="130">
          <template #default="{ row }">
            <span class="block truncate">{{ row.storageName || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="收藏时间" prop="createTime" sortable="custom" width="170">
          <template #default="{ row }">
            <AdminTimeCell :value="row.createTime" />
          </template>
        </el-table-column>
        <el-table-column width="64" align="right" fixed="right">
          <template #default="{ row }">
            <div class="zf-admin-row-actions zf-admin-row-actions--hover">
              <el-tooltip content="取消收藏" placement="top" :show-after="200">
                <button
                  type="button"
                  class="zf-icon-btn zf-icon-btn--sm favorite-list-table__unstar"
                  :disabled="loading || removingId !== null || clearing"
                  :aria-label="`取消收藏：${row.fileName}`"
                  :aria-busy="removingId === row.id"
                  data-testid="favorite-remove"
                  @click.stop="onRemove(row)"
                >
                  <ArrowPathIcon
                    v-if="removingId === row.id"
                    class="h-4 w-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  <StarSolidIcon v-else class="h-4 w-4" aria-hidden="true" />
                </button>
              </el-tooltip>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <template #pagination>
      <AdminPagination
        v-model:page="page"
        v-model:limit="limit"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        @change="loadList"
      />
    </template>
  </AdminTablePageLayout>
</template>

<script setup lang="ts">
import { ElTableColumn as TableColumn } from 'element-plus'
import { useElementSize } from '@vueuse/core'
import path from 'path-browserify'
import AdminFileCell from '~/components/admin/shared/AdminFileCell.vue'
import AdminPagination from '~/components/admin/shared/AdminPagination.vue'
import AdminTableFilterBar from '~/components/admin/shared/AdminTableFilterBar.vue'
import AdminTablePageLayout from '~/components/admin/shared/AdminTablePageLayout.vue'
import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import {
  clearInvalidFavoriteReq,
  getFavoriteListReq,
  getFavoriteStorageListReq,
  removeFavoriteReq,
  type FavoriteFileType,
  type FavoriteRecord,
  type FavoriteStorage,
} from '~/api/home/favorite'
import { loadPage } from '~/utils/pagination'
import { optionLabel } from '~/composables/link/useLinkListTable'
import { concatPathAndEncodeAll, formatPathForDisplay } from '~/utils'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import type { LinkListStatus } from '~/types/link-list-table'
import ArchiveBoxXMarkIcon from '~icons/heroicons/archive-box-x-mark'
import ArrowPathIcon from '~icons/heroicons/arrow-path'
import FolderOpenIcon from '~icons/heroicons/folder-open'
import MapPinIcon from '~icons/heroicons/map-pin'
import StarSolidIcon from '~icons/heroicons/star-solid'

const props = withDefaults(
  defineProps<{
    active?: boolean
    embeddedInDialog?: boolean
  }>(),
  {
    active: true,
    embeddedInDialog: false,
  }
)

const emit = defineEmits<{
  (_e: 'status-change', _status: LinkListStatus): void
  (_e: 'total-change', _total: number): void
  (_e: 'navigate'): void
}>()

const FILE_TYPE_OPTIONS = [
  { label: '全部', value: '' },
  { label: '文件夹', value: 'FOLDER' },
  { label: '文件', value: 'FILE' },
]

const SORT_FIELDS: Record<string, string> = {
  fileName: 'file_name',
  storageName: 'storage_id',
  createTime: 'create_time',
}

const DEFAULT_SORT = { prop: 'createTime', order: 'descending' as const }

const SKELETON_COLUMNS: AdminTableSkeletonColumn[] = [
  { minWidth: 300, type: 'file' },
  { minWidth: 130 },
  { width: 170, lines: 2 },
  { width: 64, type: 'actions', align: 'right', label: false, hoverActions: true, fixed: 'right' },
]

const router = useRouter()
const toast = useToast()

const tableWrapperRef = ref<HTMLElement>()
const { height: wrapperHeight } = useElementSize(tableWrapperRef)
const tableHeight = computed(() =>
  props.embeddedInDialog && wrapperHeight.value > 0 ? wrapperHeight.value : undefined
)

const storageList = ref<FavoriteStorage[]>([])
const records = ref<FavoriteRecord[]>([])
const total = ref(0)
const pagination = reactive({ page: 1, limit: 20 })
const { page, limit } = toRefs(pagination)
const loading = ref(false)
const firstLoadCompleted = ref(false)
const loadError = ref(false)
const clearing = ref(false)
const removingId = ref<number | null>(null)
const sort = reactive({ orderBy: 'create_time', orderDirection: 'desc' })
const filters = reactive({
  keyword: '',
  storageKey: '',
  fileType: '' as FavoriteFileType | '',
})
let requestId = 0
let storageRequestId = 0

const filterFields = computed<AdminTableFilterField[]>(() => [
  {
    prop: 'storageKey',
    label: '存储源',
    format: (value) => storageList.value.find((item) => item.key === value)?.name ?? String(value),
  },
  {
    prop: 'fileType',
    label: '类型',
    format: (value) => optionLabel(FILE_TYPE_OPTIONS, value),
  },
])

const hasFilters = computed(() =>
  Boolean(filters.keyword || filters.storageKey || filters.fileType)
)

const emptyLabel = computed(() =>
  filters.keyword ? `没有找到 “${filters.keyword}”` : '没有符合条件的收藏'
)

const emitStatus = () => {
  emit('status-change', { loading: loading.value, firstLoadCompleted: firstLoadCompleted.value })
}

const directoryOf = (row: FavoriteRecord) =>
  row.fullPath ? formatPathForDisplay(path.dirname(row.fullPath)) : '不可访问'

const openLabel = (row: FavoriteRecord) => (row.fileType === 'FOLDER' ? '进入文件夹' : '定位文件')

const rowClassName = ({ row }: { row: FavoriteRecord }) =>
  row.valid ? 'favorite-list-table__row' : 'favorite-list-table__row is-invalid'

const loadStorageList = async () => {
  const currentRequest = ++storageRequestId
  try {
    const response = await getFavoriteStorageListReq()
    if (currentRequest !== storageRequestId) return
    storageList.value = Array.isArray(response.data) ? response.data : []
  } catch (error) {
    if (currentRequest !== storageRequestId) return
    storageList.value = []
    console.error('[收藏] 加载存储源失败', error)
  }
}

const loadList = async () => {
  const currentRequest = ++requestId
  loading.value = true
  loadError.value = false
  emitStatus()
  try {
    const response = await loadPage(
      () =>
        getFavoriteListReq({
          ...pagination,
          storageKey: filters.storageKey || undefined,
          keyword: filters.keyword || undefined,
          fileType: filters.fileType || undefined,
          orderBy: sort.orderBy,
          orderDirection: sort.orderDirection,
        }),
      pagination,
      () => currentRequest === requestId
    )
    if (currentRequest !== requestId) return
    records.value = response.data
    total.value = response.dataCount
  } catch (error) {
    if (currentRequest !== requestId) return
    records.value = []
    total.value = 0
    loadError.value = true
    console.error('[收藏] 加载列表失败', error)
  } finally {
    if (currentRequest === requestId) {
      loading.value = false
      firstLoadCompleted.value = true
      emit('total-change', total.value)
      emitStatus()
    }
  }
}

const applyFilters = (patch: Partial<typeof filters>) => {
  Object.assign(filters, patch)
  page.value = 1
  loadList()
}

const onSortChange = ({
  prop,
  order,
}: {
  prop: string | null
  order: 'ascending' | 'descending' | null
}) => {
  if (prop && order && SORT_FIELDS[prop]) {
    sort.orderBy = SORT_FIELDS[prop]
    sort.orderDirection = order === 'ascending' ? 'asc' : 'desc'
  } else {
    sort.orderBy = 'create_time'
    sort.orderDirection = 'desc'
  }
  page.value = 1
  loadList()
}

const openFavorite = (row: FavoriteRecord) => {
  if (loading.value) return
  if (!row.valid) {
    toast.warning('该收藏已失效，源文件可能已被删除或移动')
    return
  }
  if (!row.storageKey) {
    toast.warning('该收藏所属存储源已不存在')
    return
  }
  if (!row.fullPath) {
    toast.warning('该收藏的路径不可访问')
    return
  }
  emit('navigate')
  if (row.fileType === 'FOLDER') {
    router.push(concatPathAndEncodeAll('/', row.storageKey, row.fullPath))
  } else {
    const base = concatPathAndEncodeAll('/', row.storageKey, path.dirname(row.fullPath))
    router.push(`${base}?locate=${encodeURIComponent(row.fileName)}&locateType=${row.fileType}`)
  }
}

const onRemove = async (row: FavoriteRecord) => {
  if (removingId.value !== null || clearing.value) return
  removingId.value = row.id
  try {
    await removeFavoriteReq({ favoriteId: row.id })
    toast.success('已取消收藏')
    await Promise.all([loadList(), loadStorageList()])
  } catch (error) {
    console.error('[收藏] 取消收藏失败', error)
    toast.error('取消收藏失败')
  } finally {
    removingId.value = null
  }
}

const onClearInvalid = async () => {
  if (clearing.value || removingId.value !== null) return
  clearing.value = true
  try {
    const response = await clearInvalidFavoriteReq()
    if (typeof response.data !== 'number') throw new Error('清理失效收藏响应格式不正确')
    toast.success(response.data > 0 ? `已清除 ${response.data} 条失效收藏` : '没有失效收藏')
    page.value = 1
    await Promise.all([loadList(), loadStorageList()])
  } catch (error) {
    console.error('[收藏] 清理失效收藏失败', error)
    toast.error('清除失效收藏失败')
  } finally {
    clearing.value = false
  }
}

watch(
  () => props.active,
  (active) => {
    if (!active) return
    loadStorageList()
    loadList()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  requestId += 1
  storageRequestId += 1
})

const ElTableColumn = TableColumn<FavoriteRecord>
</script>

<style scoped>
.favorite-list-table__body {
  @apply flex min-h-0 flex-1 flex-col overflow-hidden;
}

.favorite-list-table__unstar {
  @apply text-warning hover:bg-warning/10 hover:text-warning disabled:cursor-wait disabled:opacity-50;
}

:deep(.favorite-list-table__row) {
  @apply cursor-pointer;
}

:deep(.favorite-list-table__row.is-invalid .zf-admin-cell-identity) {
  @apply opacity-60;
}
</style>
