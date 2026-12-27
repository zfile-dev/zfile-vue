<template>
  <div ref="linkPage" class="zf-admin-download-link flex h-full flex-col">
    <AdminSettingLayout>
      <AdminPageHeader title="短链管理" />

      <AdminTablePageLayout :show-tools="false" :show-pagination="showList && total > 0">
        <template #search>
          <AdminTableFilterBar
            :values="searchParam"
            :fields="filterFields"
            keyword-prop="keyword"
            keyword-placeholder="搜索文件名或短链 Key"
            :selected-count="selectedRows.length"
            :loading="loading"
            @keyword-pending="keywordPending = $event"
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
                  type="daterange"
                  v-bind="tableDatePicker"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                />
              </el-form-item>
            </template>
            <template #tools>
              <AdminListExportButton
                :keyword-pending="keywordPending"
                :disabled="loading || !!loadError"
                @export="batchExportLink"
                >导出短链</AdminListExportButton
              >
              <el-button :icon="ClockIcon" @click="deleteExpireLink">删除过期短链</el-button>
            </template>
            <template #selection>
              <el-button type="danger" plain :icon="TrashIcon" @click="batchDeleteLink">
                删除
              </el-button>
            </template>
          </AdminTableFilterBar>
        </template>

        <DefineRecordIdentity v-slot="{ row }">
          <AdminFileCell :path="row.url"
        /></DefineRecordIdentity>
        <DefineStorage v-slot="{ row }"
          ><span class="zf-admin-cell-identity">
            <AdminStorageTypeIcon
              :type="row.storageType?.key"
              :inactive="row.storageKey != null && inactiveStorageKeys.has(row.storageKey)"
            />
            <span class="truncate">{{ row.storageName || '-' }}</span>
          </span>
        </DefineStorage>
        <DefineRecordActions v-slot="{ row }"
          ><div class="zf-admin-row-actions gap-2">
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
                  class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
                  aria-label="删除短链"
                >
                  <TrashIcon aria-hidden="true" />删除
                </button>
              </template>
            </el-popconfirm>
          </div></DefineRecordActions
        >
        <ListLoadError
          v-if="loadError"
          :message="loadError"
          :has-data="showList"
          @retry="loadData"
        />
        <AdminTableSkeleton
          v-if="initialLoading"
          :columns="tableSkeletonColumns"
          :card-below="cardBelow"
          :row-height="compact ? 83 : 66"
          :card="{ identity: 'file', fields: 5, height: 221 }"
        />

        <ElTablePlus
          v-if="showList"
          ref="tableRef"
          v-loading="loading"
          selection-key="id"
          :card-below="cardBelow"
          :data="pageData"
          :size="globalConfigStore.adminTable.size"
          @selection-change="selectedRows = $event"
        >
          <ElTableColumnPlus type="selection" width="40" />
          <ElTableColumnPlus
            :label="compact ? '文件 / 存储源' : '文件'"
            :min-width="compact ? 132 : 188"
          >
            <template #default="{ row }">
              <RecordIdentity :row="row" />
              <div v-if="compact" class="mt-1 text-xs text-secondary">
                <RecordStorage :row="row" />
              </div>
            </template>
          </ElTableColumnPlus>
          <ElTableColumnPlus label="短链" min-width="130">
            <template #default="{ row }">
              <ShortLinkCell :link="row.shortLink" />
            </template>
          </ElTableColumnPlus>
          <ElTableColumnPlus v-if="!compact" label="存储源" min-width="108">
            <template #default="{ row }"><RecordStorage :row="row" /></template>
          </ElTableColumnPlus>
          <ElTableColumnPlus label="创建用户" min-width="96">
            <template #default="{ row }"
              ><AdminUserCell :name="row.nickname || row.username">
                <template v-if="row.nickname && row.username && row.nickname !== row.username" #sub>
                  <span :title="row.username">{{ row.username }}</span>
                </template>
              </AdminUserCell></template
            >
          </ElTableColumnPlus>
          <ElTableColumnPlus label="创建时间" :width="createdWidth">
            <template #default="{ row }"
              ><AdminTimeCell :value="serverTimeToLocal(row.createDate)"
            /></template>
          </ElTableColumnPlus>
          <ElTableColumnPlus label="过期时间" width="160">
            <template #default="{ row }"
              ><AdminExpiryCell :value="row.expireDate" :expired="row.expired"
            /></template>
          </ElTableColumnPlus>
          <ElTableColumnPlus label="操作" width="88" align="right">
            <template #default="{ row }"><RecordActions :row="row" /></template>
          </ElTableColumnPlus>
          <template #record="{ index, toggle, selected }">
            <div class="flex items-start gap-3">
              <el-checkbox :model-value="selected" aria-label="选中此条记录" @change="toggle()" />
              <div class="min-w-0 flex-1 space-y-2">
                <RecordIdentity :row="pageData[index]" />
                <dl
                  class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-xs text-secondary"
                >
                  <dt>存储源</dt>
                  <dd class="min-w-0"><RecordStorage :row="pageData[index]" /></dd>
                  <dt>创建用户</dt>
                  <dd class="break-all text-regular">
                    {{ resolveCreatorDisplayName(pageData[index]) }}
                  </dd>
                  <dt>创建时间</dt>
                  <dd class="tabular-nums text-regular">
                    {{ serverTimeToLocal(pageData[index].createDate) || '—' }}
                  </dd>
                  <dt>过期时间</dt>
                  <dd>
                    <AdminExpiryCell
                      :value="pageData[index].expireDate"
                      :expired="pageData[index].expired"
                    />
                  </dd>
                  <dt>短链</dt>
                  <dd class="flex min-w-0 items-center justify-between gap-2">
                    <ShortLinkCell :link="pageData[index].shortLink" />
                    <RecordActions :row="pageData[index]" />
                  </dd>
                </dl>
              </div>
            </div>
          </template>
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
        </ElTablePlus>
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
import ListLoadError from '~/components/common/ListLoadError.vue'
import { createReusableTemplate, useElementSize } from '@vueuse/core'
const cardBelow = 752
const { width: linkWidth } = useElementSize(useTemplateRef('linkPage'))
const compact = computed(() => linkWidth.value < 1000)
const createdWidth = computed(() => (linkWidth.value < 812 ? 100 : 172))
const [DefineStorage, RecordStorage] = createReusableTemplate<{ row: ShortLinkItem }>()
const [DefineRecordIdentity, RecordIdentity] = createReusableTemplate<{ row: ShortLinkItem }>()
const [DefineRecordActions, RecordActions] = createReusableTemplate<{ row: ShortLinkItem }>()

import AdminStorageLabel from '~/components/admin/shared/AdminStorageLabel.vue'
import AdminUserFilter from '~/components/admin/shared/AdminUserFilter.vue'
import type { AdminUserFilterValue } from '~/types/admin/user-filter'
import { userFilterParams, formatUserFilter } from '~/utils/admin-user-filter'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import { formatLocalDateTime } from '~/utils'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import {
  confirmAdminDelete,
  useAdminBatchDeleteFlow,
} from '~/composables/admin/useAdminBatchDelete'
import { useAdminPagedList } from '~/composables/admin/useAdminPagedList'
import { countActiveFilters, tableDatePicker } from '~/composables/admin/useAdminTableFilter'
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
import { serverTimeToLocal } from '~/utils/server-time'
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import AdminExpiryCell from '~/components/admin/shared/AdminExpiryCell.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import useGlobalConfigStore from '~/stores/global-config'
import TrashIcon from '~icons/heroicons/trash'
import AdminListExportButton from '~/components/admin/shared/AdminListExportButton.vue'
import ClockIcon from '~icons/heroicons/clock'
import ShortLinkCell from '~/components/short-link/ShortLinkCell.vue'

interface CreatorOption {
  id: number
  username?: string
  nickname?: string
  enable?: boolean
}

const toast = useToast()
let globalConfigStore = useGlobalConfigStore()

const tableSkeletonColumns = computed<AdminTableSkeletonColumn[]>(() => [
  { width: 40, type: 'checkbox' },
  { minWidth: compact.value ? 132 : 188, type: 'file', lines: compact.value ? 3 : 2 },
  { minWidth: 130 },
  ...(compact.value ? [] : [{ minWidth: 108 }]),
  { minWidth: 96, type: 'avatar', lines: 2 },
  { width: createdWidth.value, lines: createdWidth.value === 100 ? 3 : 2 },
  { width: 160, lines: 2 },
  { width: 88, type: 'buttons', align: 'right' },
])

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

const {
  loading,
  initialLoading,
  pageData,
  total,
  showList,
  loadError,
  reload: loadData,
} = useAdminPagedList(() => getShortLinkListReq(buildQueryParams()), searchParam.value)

const hasFilters = computed(
  () => countActiveFilters(searchParam.value, [...filterFields, { prop: 'keyword', label: '' }]) > 0
)

const applyFilters = (patch: Partial<typeof searchParam.value>) => {
  Object.assign(searchParam.value, patch)
  searchParam.value.page = 1
  loadData()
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
const keywordPending = ref(false)
const selectedRows = ref<ShortLinkItem[]>([])
const { batchDelete: batchDeleteLink } = useAdminBatchDeleteFlow<ShortLinkItem>({
  entityName: '短链',
  getSelectionRows: (): ShortLinkItem[] => selectedRows.value,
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
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 短链管理
</route>
