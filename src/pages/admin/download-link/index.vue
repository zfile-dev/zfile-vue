<template>
  <div class="zf-admin-download-link flex h-full flex-col">
    <AdminSettingLayout>
      <AdminPageHeader title="短链管理" />

      <AdminTablePageLayout :show-tools="false">
        <template #search>
          <AdminTableFilterBar
            :values="searchParam"
            :fields="filterFields"
            keyword-prop="keyword"
            keyword-placeholder="搜索文件名或短链 Key"
            :selected-count="selectedRows.length"
            :loading="loading"
            @apply="applyFilters"
            @clear-selection="tableRef?.clearSelection()"
          >
            <template #chip-storageId="{ text, value }">
              <AdminStorageLabel :name="text" :inactive="findStorage(value)?.enable === false" />
            </template>
            <template #filters="{ draft }">
              <el-form-item label="存储源">
                <ZPinyinSelect
                  v-model="draft.storageId"
                  placeholder="全部存储源"
                  clearable
                  filterable
                >
                  <template #label="{ label, value }">
                    <AdminStorageLabel
                      :name="label"
                      :inactive="findStorage(value)?.enable === false"
                    />
                  </template>
                  <el-option
                    v-for="item in storageOptions"
                    :key="item.id"
                    :label="item.name"
                    :value="item.id"
                  >
                    <div class="flex justify-between gap-6">
                      <span class="flex items-center gap-2">
                        <AdminStorageTypeIcon
                          :type="item.type.key"
                          :inactive="item.enable === false"
                        />
                        <AdminStorageLabel :name="item.name" :inactive="item.enable === false" />
                      </span>
                      <span class="text-placeholder">{{ item.type.description }}</span>
                    </div>
                  </el-option>
                </ZPinyinSelect>
              </el-form-item>
              <el-form-item label="创建用户">
                <AdminUserFilter v-model="draft.userFilter" />
              </el-form-item>
              <el-form-item label="创建时间">
                <ElDatePickerPlus
                  v-model="draft.searchDate"
                  :shortcuts="shortcuts"
                  type="daterange"
                  :value-format="dateValueFormat"
                  :default-time="defaultTime"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                />
              </el-form-item>
            </template>
            <template #tools>
              <el-button :icon="DocumentArrowDownIcon" @click="batchExportLink">导出短链</el-button>
              <el-button :icon="ClockIcon" @click="deleteExpireLink">删除过期短链</el-button>
            </template>
            <template #selection>
              <el-button type="danger" plain :icon="TrashIcon" @click="batchDeleteLink">
                删除
              </el-button>
            </template>
          </AdminTableFilterBar>
        </template>

        <AdminTableSkeleton
          v-if="initialLoading"
          :row-height="66"
          :columns="tableSkeletonColumns"
        />

        <el-table
          v-else
          ref="tableRef"
          v-loading="loading"
          :data="pageData"
          :size="globalConfigStore.adminTable.size"
          @selection-change="selectedRows = $event"
        >
          <el-table-column type="selection" width="44" />
          <el-table-column label="短链 Key" min-width="150">
            <template #default="{ row }">
              <span class="zf-admin-cell-stack">
                <span class="zf-admin-cell-main font-mono text-xs">
                  <span class="truncate">{{ row.shortKey }}</span>
                  <span class="zf-admin-cell-tools">
                    <ZCopyButton class="zf-admin-cell-tool" :text="row.shortLink" label="短链" />
                  </span>
                </span>
                <a
                  v-if="row.shortLink"
                  :href="row.shortLink"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="zf-admin-cell-sub zf-admin-cell-sub--link font-mono"
                  :title="`打开短链 ${row.shortLink}`"
                >
                  {{ shortLinkPath(row.shortLink) }}
                </a>
              </span>
            </template>
          </el-table-column>
          <el-table-column label="文件" min-width="260">
            <template #default="{ row }">
              <AdminFileCell :path="row.url" />
            </template>
          </el-table-column>
          <el-table-column label="存储源" min-width="150">
            <template #default="{ row }">
              <span class="zf-admin-cell-identity">
                <AdminStorageTypeIcon
                  :type="row.storageType?.key"
                  :inactive="row.storageKey != null && inactiveStorageKeys.has(row.storageKey)"
                />
                <span class="truncate">{{ row.storageName || '-' }}</span>
              </span>
            </template>
          </el-table-column>
          <el-table-column label="创建用户" min-width="140">
            <template #default="{ row }">
              <AdminUserCell :name="resolveCreatorDisplayName(row)" />
            </template>
          </el-table-column>
          <el-table-column label="过期时间" width="160">
            <template #default="{ row }">
              <AdminExpiryCell :value="row.expireDate" :expired="row.expired" />
            </template>
          </el-table-column>
          <el-table-column label="创建时间" width="160">
            <template #default="{ row }">
              <AdminTimeCell :value="row.createDate" />
            </template>
          </el-table-column>
          <el-table-column width="64" align="right" fixed="right">
            <template #default="{ row }">
              <div class="zf-admin-row-actions zf-admin-row-actions--hover">
                <el-popconfirm
                  title="确定删除该短链？"
                  confirm-button-text="删除"
                  confirm-button-type="danger"
                  cancel-button-text="取消"
                  @confirm="deleteLink(row.id)"
                >
                  <template #reference>
                    <button
                      type="button"
                      class="zf-icon-btn zf-icon-btn--sm zf-icon-btn--danger"
                      aria-label="删除短链"
                    >
                      <TrashIcon class="h-4 w-4" aria-hidden="true" />
                    </button>
                  </template>
                </el-popconfirm>
              </div>
            </template>
          </el-table-column>
          <template #empty>
            <ZEmptyState
              v-if="hasFilters"
              illustration="filter"
              compact
              label="没有符合条件的短链"
            />
            <ZEmptyState
              v-else
              illustration="link"
              label="还没有短链"
              description="用户在文件列表中选中文件，从菜单选择「获取链接 → 生成短链」后，短链会显示在这里。"
            >
              <router-link to="/admin/download-link/setting" class="link text-sm font-medium">
                直/短链设置
              </router-link>
            </ZEmptyState>
          </template>
        </el-table>

        <template #pagination>
          <AdminPagination
            v-model:page="searchParam.page"
            v-model:limit="searchParam.limit"
            :total="total"
            @change="loadData"
          />
        </template>
      </AdminTablePageLayout>
    </AdminSettingLayout>
  </div>
</template>

<script setup lang="ts">
import { ElTableColumn as TableColumn } from 'element-plus'
import AdminStorageLabel from '~/components/admin/shared/AdminStorageLabel.vue'
import AdminUserFilter from '~/components/admin/shared/AdminUserFilter.vue'
import type { AdminUserFilterValue } from '~/types/admin/user-filter'
import { userFilterParams, formatUserFilter } from '~/utils/admin-user-filter'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import { dateValueFormat, defaultTime, shortcuts, formatLocalDateTime } from '~/utils'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import {
  confirmAdminDelete,
  useAdminBatchDeleteFlow,
} from '~/composables/admin/useAdminBatchDelete'
import { useAdminPagedList } from '~/composables/admin/useAdminPagedList'
import { countActiveFilters } from '~/composables/admin/useAdminTableFilter'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import type { ShortLinkItem } from '~/types/short-link'
import { useTemplateRef } from 'vue'
import { runBlockingTask } from '~/composables/useBlockingTask'
import { downloadResponseBlob } from '~/utils/download'

import useStorageList from '~/composables/admin/useStorageList'
import {
  batchDeleteShortLinkReq,
  deleteExpireLinkReq,
  deleteShortLinkReq,
  exportShortLinkListReq,
  getShortLinkListReq,
} from '~/api/admin/admin-short-link'

import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import AdminTableFilterBar from '~/components/admin/shared/AdminTableFilterBar.vue'
import AdminFileCell from '~/components/admin/shared/AdminFileCell.vue'
import AdminUserCell from '~/components/admin/shared/AdminUserCell.vue'
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import AdminExpiryCell from '~/components/admin/shared/AdminExpiryCell.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import useGlobalConfigStore from '~/stores/global-config'
import TrashIcon from '~icons/heroicons/trash'
import DocumentArrowDownIcon from '~icons/heroicons/document-arrow-down'
import ClockIcon from '~icons/heroicons/clock'
import ZCopyButton from '~/components/ZCopyButton.vue'

interface CreatorOption {
  id: number
  username?: string
  nickname?: string
  enable?: boolean
}

const toast = useToast()
let globalConfigStore = useGlobalConfigStore()

const tableSkeletonColumns: AdminTableSkeletonColumn[] = [
  { width: 44, type: 'checkbox' },
  { minWidth: 150, lines: 2 },
  { minWidth: 260, type: 'file' },
  { minWidth: 150 },
  { minWidth: 140, type: 'avatar' },
  { width: 160, lines: 2 },
  { width: 160, lines: 2 },
  { width: 64, type: 'actions', align: 'right', label: false, hoverActions: true },
]

const searchParam = ref<{
  storageId: number | undefined
  userFilter: AdminUserFilterValue
  page: number
  limit: number
  keyword: string
  searchDate: string[]
}>({
  storageId: undefined,
  userFilter: null,
  page: 1,
  limit: 10,
  keyword: '',
  searchDate: [],
})

const { storageList: storageOptions, inactiveStorageKeys } = useStorageList()
const findStorage = (value: unknown) => storageOptions.value.find((item) => item.id === value)

const filterFields: AdminTableFilterField[] = [
  {
    prop: 'storageId',
    label: '存储源',
    empty: null,
    format: (value) => findStorage(value)?.name ?? `#${String(value)}`,
  },
  {
    prop: 'userFilter',
    label: '创建用户',
    empty: null,
    format: formatUserFilter,
  },
  { prop: 'searchDate', label: '创建时间' },
]

const buildQueryParams = () => {
  const { userFilter, ...params } = searchParam.value
  return { ...params, ...userFilterParams(userFilter) }
}

const { loading, initialLoading, pageData, total, loadData } = useAdminPagedList(() =>
  getShortLinkListReq(buildQueryParams())
)

const hasFilters = computed(
  () => countActiveFilters(searchParam.value, [...filterFields, { prop: 'keyword', label: '' }]) > 0
)

const applyFilters = (patch: Partial<typeof searchParam.value>) => {
  Object.assign(searchParam.value, patch)
  searchParam.value.page = 1
  loadData()
}

const shortLinkPath = (link?: string) => {
  if (!link) return ''
  try {
    return new URL(link).pathname
  } catch {
    return link
  }
}

onMounted(() => {
  loadData()
})

const deleteLink = (id: number) => {
  deleteShortLinkReq(id).then(() => {
    toast.success('删除成功')
    loadData()
  })
}

const tableRef = useTemplateRef('tableRef')
const selectedRows = ref<ShortLinkItem[]>([])
const { batchDelete: batchDeleteLink } = useAdminBatchDeleteFlow<ShortLinkItem>({
  entityName: '短链',
  getSelectionRows: (): ShortLinkItem[] => tableRef.value?.getSelectionRows() ?? [],
  deleteRows: (rows) => batchDeleteShortLinkReq({ ids: rows.map((item) => item.id) }),
  reload: loadData,
})

const deleteExpireLink = () => {
  confirmAdminDelete({
    title: '删除过期短链',
    message: '删除所有过期短链？其下载日志将一并删除。',
  }).then((confirmed) => {
    if (!confirmed) return
    deleteExpireLinkReq().then((res) => {
      toast.success(`成功删除 ${res.data} 条`)
      loadData()
    })
  })
}

const batchExportLink = () => {
  runBlockingTask(() => exportShortLinkListReq(buildQueryParams()), { text: '正在导出…' })
    .then((res) => {
      const fileName = `ZFile 短链导出 - ${formatLocalDateTime(new Date())}.xlsx`
      console.info('[DownloadLink] 开始下载短链导出文件:', fileName)
      downloadResponseBlob(res, decodeURI(fileName))
      console.info('[DownloadLink] 短链导出文件下载完成:', fileName)
      toast.success('已开始下载')
    })
    .catch(() => {
      toast.error('下载失败')
    })
}

const resolveCreatorDisplayName = (user: CreatorOption | null | undefined) => {
  if (!user) {
    return '-'
  }
  const username = user.username || ''
  const nickname = user.nickname || ''
  if (!nickname) {
    return username || '-'
  }
  if (!username || nickname === username) {
    return nickname
  }
  return `${nickname} (${username})`
}

const ElTableColumn = TableColumn<ShortLinkItem>
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 短链管理
</route>
