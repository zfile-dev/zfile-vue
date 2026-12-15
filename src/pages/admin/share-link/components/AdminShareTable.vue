<template>
  <AdminTablePageLayout
    ref="sharePage"
    class="zf-admin-share-table"
    :show-tools="false"
    :show-pagination="pagination.total > 0"
  >
    <template #search>
      <AdminTableFilterBar
        :values="filters"
        :fields="filterFields"
        keyword-prop="keyword"
        keyword-placeholder="搜索分享码或名称"
        :selected-count="selectedRows.length"
        :loading="loading"
        @keyword-pending="keywordPending = $event"
        @apply="applyFilters"
        @clear-selection="tableRef?.clearSelection()"
      >
        <template #chip-storageKey="{ text, value }">
          <AdminStorageLabel :name="text" :inactive="findStorage(value)?.enable === false" />
        </template>
        <template #filters="{ draft }">
          <el-form-item label="所属用户">
            <AdminUserFilter v-model="draft.userFilter" />
          </el-form-item>
          <el-form-item label="存储源">
            <ZPinyinSelect v-model="draft.storageKey" clearable filterable placeholder="全部存储源">
              <template #label="{ label, value }">
                <AdminStorageLabel :name="label" :inactive="findStorage(value)?.enable === false" />
              </template>
              <el-option
                v-for="item in storageOptions"
                :key="item.key"
                :label="item.name"
                :value="item.key"
              >
                <span class="flex items-center gap-2">
                  <AdminStorageTypeIcon :type="item.type?.key" :inactive="item.enable === false" />
                  <AdminStorageLabel :name="item.name" :inactive="item.enable === false" />
                </span>
              </el-option>
            </ZPinyinSelect>
          </el-form-item>
          <el-form-item label="状态">
            <el-select v-model="draft.status">
              <el-option
                v-for="option in LINK_STATUS_OPTIONS"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="忽略文件夹密码">
            <el-select v-model="draft.ignoreFolderPassword">
              <el-option
                v-for="option in IGNORE_PASSWORD_OPTIONS"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="创建时间">
            <ElDatePickerPlus
              v-model="draft.createDate"
              type="daterange"
              v-bind="tableDatePicker"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              :editable="false"
            />
          </el-form-item>
        </template>
        <template #tools>
          <AdminListExportButton
            :keyword-pending="keywordPending"
            :disabled="loading || !!loadError"
            @export="exportShares"
            >导出分享</AdminListExportButton
          >
          <el-button :icon="CogIcon" @click="openShareExpireConfig">分享设置</el-button>
          <el-dropdown trigger="click" @command="handleCleanCommand">
            <el-button :loading="cleanExpiredLoading || cleanAllLoading">
              <TrashIcon class="mr-1.5 h-4 w-4" aria-hidden="true" />
              清理
              <ChevronDownIcon class="ml-1 h-4 w-4" aria-hidden="true" />
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="expired">清理过期分享</el-dropdown-item>
                <el-dropdown-item command="all">
                  <span class="text-danger">清空全部分享</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
        <template #selection>
          <el-button :icon="ShieldCheckIcon" @click="openBatchPermissionDialog">修改权限</el-button>
          <el-button type="danger" plain :icon="TrashIcon" @click="batchDeleteShares">
            删除
          </el-button>
        </template>
      </AdminTableFilterBar>
    </template>

    <ListLoadError
      v-if="loadError"
      :message="loadError"
      :has-data="firstLoadCompleted"
      @retry="fetchList()"
    />
    <DefineRecordIdentity v-slot="{ row }">
      <AdminFileCell
        :path="getSharePath(row)"
        :name="displayName(row)"
        :icon-name="row.shareEntries[0]?.name"
        :folder="isFolderShare(row)"
      >
        <template #tools>
          <span
            class="zf-admin-cell-tools"
            :class="{ 'zf-admin-cell-tools--active': copyMenuShareKey === row.shareKey }"
          >
            <el-dropdown
              :trigger="touchNavigation ? 'click' : 'hover'"
              placement="bottom-start"
              @command="(command: string) => handleCopyCommand(command, row)"
              @visible-change="handleCopyMenuVisible($event, row)"
            >
              <button
                type="button"
                class="zf-icon-btn zf-admin-cell-tool"
                :aria-label="touchNavigation ? '分享复制选项' : '复制分享链接'"
                @click="!touchNavigation && copyLink(row)"
              >
                <ClipboardDocumentIcon aria-hidden="true" />
              </button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="copy-link">复制分享链接</el-dropdown-item>
                  <el-dropdown-item
                    v-if="row.needPassword && row.password"
                    command="copy-link-password"
                  >
                    复制带密码链接
                  </el-dropdown-item>
                  <el-dropdown-item command="copy-key">复制分享码</el-dropdown-item>
                  <el-dropdown-item command="copy-path">复制分享路径</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
            <el-tooltip content="查看二维码" placement="top" :show-after="200">
              <button
                type="button"
                class="zf-icon-btn zf-admin-cell-tool"
                aria-label="查看二维码"
                @click="openQrCode(row)"
              >
                <QrCodeIcon aria-hidden="true" />
              </button>
            </el-tooltip>
            <el-tooltip content="打开分享" placement="top" :show-after="200">
              <button
                type="button"
                class="zf-icon-btn zf-admin-cell-tool"
                aria-label="打开分享"
                @click="openShare(row)"
              >
                <ArrowTopRightOnSquareIcon aria-hidden="true" />
              </button>
            </el-tooltip>
          </span>
        </template>
        <template #sub>
          <span class="zf-admin-share-table__meta">
            <span class="font-mono">{{ row.shareKey }}</span>
            <template v-if="row.needPassword && row.password">
              <span aria-hidden="true">·</span>
              <span
                >密码 <span class="font-mono">{{ row.password }}</span></span
              >
            </template>
            <template v-if="row.shareEntries.length > 1">
              <span aria-hidden="true">·</span>
              <ShareEntriesPopover
                :entries="row.shareEntries"
                :share-path="row.sharePath"
                :storage-name="row.storageName"
              />
            </template>
          </span>
        </template>
      </AdminFileCell>
    </DefineRecordIdentity>
    <DefineStorage v-slot="{ row }">
      <span class="zf-admin-cell-identity">
        <AdminStorageTypeIcon
          :type="findStorage(row.storageKey)?.type?.key"
          :inactive="findStorage(row.storageKey)?.enable === false"
        />
        <span class="truncate" :title="row.storageName || row.storageKey">{{
          row.storageName || row.storageKey || '—'
        }}</span>
      </span>
    </DefineStorage>
    <DefineStats v-slot="{ row }">
      <span class="break-all tabular-nums" title="统计数据可能有数秒延迟"
        >{{ (row.accessCount || 0).toLocaleString() }} /
        {{ (row.downloadCount || 0).toLocaleString() }}</span
      >
    </DefineStats>
    <DefineRecordActions v-slot="{ row }"
      ><div class="zf-admin-row-actions gap-2">
        <el-popconfirm
          title="确定删除该分享？"
          width="180"
          confirm-button-text="删除"
          confirm-button-type="danger"
          cancel-button-text="取消"
          @confirm="deleteShare(row)"
        >
          <template #reference>
            <button
              type="button"
              class="zf-icon-btn zf-icon-btn--sm zf-icon-btn--danger"
              aria-label="删除分享"
            >
              <TrashIcon class="h-4 w-4" aria-hidden="true" />
            </button>
          </template>
        </el-popconfirm></div
    ></DefineRecordActions>
    <AdminTableSkeleton
      v-if="!firstLoadCompleted && !loadError"
      :rows="8"
      :columns="skeletonColumns"
      :card-below="cardBelow"
      :row-height="combineStorage ? 112 : 91"
      :card="{ identity: 'file', fields: 6, height: 312 }"
    />
    <ElTablePlus
      v-if="firstLoadCompleted"
      ref="tableRef"
      v-loading="loading"
      selection-key="shareKey"
      :card-below="cardBelow"
      :data="list"
      :size="tableSize"
      @selection-change="selectedRows = $event"
    >
      <template #empty>
        <ZEmptyState v-if="hasFilters" illustration="filter" compact label="没有符合条件的分享" />
        <ZEmptyState v-else illustration="share" label="还没有分享" />
      </template>
      <ElTableColumnPlus type="selection" width="40" />
      <ElTableColumnPlus
        :label="combineStorage ? '分享内容 / 存储源' : '分享内容'"
        :min-width="compact ? 140 : 186"
      >
        <template #default="{ row }">
          <RecordIdentity v-if="row.shareEntries" :row="row" />
          <div v-if="combineStorage" class="mt-1 text-xs text-secondary">
            <RecordStorage :row="row" />
          </div>
        </template>
      </ElTableColumnPlus>
      <ElTableColumnPlus v-if="!combineStorage" label="存储源" min-width="116">
        <template #default="{ row }"><RecordStorage :row="row" /></template>
      </ElTableColumnPlus>
      <ElTableColumnPlus label="所属用户" :min-width="compact ? 100 : 114">
        <template #default="{ row }">
          <AdminUserCell :name="row.nickname || row.username">
            <template v-if="row.nickname && row.username && row.nickname !== row.username" #sub>
              <span class="font-mono">{{ row.username }}</span>
            </template>
          </AdminUserCell>
        </template>
      </ElTableColumnPlus>
      <ElTableColumnPlus v-if="!compact" label="访问 / 下载" width="96">
        <template #default="{ row }"><RecordStats :row="row" /></template>
      </ElTableColumnPlus>
      <ElTableColumnPlus
        :label="compact ? '权限 / 统计' : '分享权限'"
        :min-width="compact ? 118 : 132"
      >
        <template #default="{ row }">
          <AdminSharePermissionCell :row="row" @saved="fetchList()" />
          <div v-if="compact" class="mt-1 text-xs text-secondary">
            访问 / 下载 <RecordStats :row="row" />
          </div>
        </template>
      </ElTableColumnPlus>
      <ElTableColumnPlus label="创建时间" :width="createdWidth">
        <template #default="{ row }"
          ><AdminTimeCell :value="serverTimeToLocal(row.createDate)"
        /></template>
      </ElTableColumnPlus>
      <ElTableColumnPlus label="有效期至" width="160">
        <template #default="{ row }"
          ><AdminExpiryCell :value="row.expireDate" :expired="row.expired || undefined"
        /></template>
      </ElTableColumnPlus>
      <ElTableColumnPlus label="操作" width="52" align="right">
        <template #default="{ row }">
          <RecordActions v-if="row.shareEntries" :row="row" />
        </template>
      </ElTableColumnPlus>
      <template #record="{ index, toggle, selected }">
        <div class="flex items-start gap-3">
          <el-checkbox :model-value="selected" aria-label="选中此条记录" @change="toggle()" />
          <div class="min-w-0 flex-1 space-y-2">
            <RecordIdentity :row="list[index]" />
            <dl
              class="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 text-xs text-secondary"
            >
              <dt>存储源</dt>
              <dd class="min-w-0"><RecordStorage :row="list[index]" /></dd>
              <dt>所属用户</dt>
              <dd class="break-all text-regular">
                {{ list[index].nickname || list[index].username || '—' }}
              </dd>
              <dt>访问 / 下载</dt>
              <dd><RecordStats :row="list[index]" /></dd>
              <dt>创建时间</dt>
              <dd class="tabular-nums text-regular">
                {{ serverTimeToLocal(list[index].createDate) || '—' }}
              </dd>
              <dt>有效期至</dt>
              <dd>
                <AdminExpiryCell
                  :value="list[index].expireDate"
                  :expired="list[index].expired || undefined"
                />
              </dd>
              <dt>分享权限</dt>
              <dd class="min-w-0">
                <AdminSharePermissionCell :row="list[index]" @saved="fetchList()" />
              </dd>
            </dl>
            <div class="flex justify-end text-sm">
              <RecordActions :row="list[index]" />
            </div>
          </div>
        </div> </template
    ></ElTablePlus>
    <template #pagination>
      <AdminPagination
        v-model:page="pagination.page"
        v-model:limit="pagination.limit"
        :total="pagination.total"
        :page-sizes="[10, 20, 50, 100]"
        @change="fetchList()"
      />
    </template>

    <ShareQrCodeDialog ref="qrDialogRef" />
    <ShareExpireConfigDialog ref="shareExpireConfigRef" />
    <SharePermissionEditDialog ref="permissionDialogRef" @saved="handlePermissionSaved" />
  </AdminTablePageLayout>
</template>

<script setup lang="ts">
import { createReusableTemplate, useElementSize } from '@vueuse/core'
const cardBelow = 710
const { width: shareWidth } = useElementSize(useTemplateRef('sharePage'))
const combineStorage = computed(() => shareWidth.value < 1076)
const compact = computed(() => shareWidth.value < 960)
const createdWidth = computed(() => (shareWidth.value < 846 ? 100 : 172))
const [DefineStorage, RecordStorage] = createReusableTemplate<{ row: ShareListRow }>()
const [DefineStats, RecordStats] = createReusableTemplate<{ row: ShareListRow }>()
const [DefineRecordIdentity, RecordIdentity] = createReusableTemplate<{ row: ShareListRow }>()
const [DefineRecordActions, RecordActions] = createReusableTemplate<{ row: ShareListRow }>()

import { touchNavigation } from '~/utils/models/window'
import AdminStorageLabel from '~/components/admin/shared/AdminStorageLabel.vue'
import AdminUserFilter from '~/components/admin/shared/AdminUserFilter.vue'
import { formatUserFilter } from '~/utils/admin-user-filter'
import AdminFileCell from '~/components/admin/shared/AdminFileCell.vue'
import AdminExpiryCell from '~/components/admin/shared/AdminExpiryCell.vue'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import AdminTableFilterBar from '~/components/admin/shared/AdminTableFilterBar.vue'
import ListLoadError from '~/components/common/ListLoadError.vue'
import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import { serverTimeToLocal } from '~/utils/server-time'
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import AdminUserCell from '~/components/admin/shared/AdminUserCell.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import ShareQrCodeDialog from '~/components/share/ShareQrCodeDialog.vue'
import ShareExpireConfigDialog from '~/components/share/ShareExpireConfigDialog.vue'
import SharePermissionEditDialog from '~/components/share/SharePermissionEditDialog.vue'
import AdminSharePermissionCell from './AdminSharePermissionCell.vue'
import ShareEntriesPopover from '~/components/share/ShareEntriesPopover.vue'

import { countActiveFilters, tableDatePicker } from '~/composables/admin/useAdminTableFilter'
import { useShareDisplay } from '~/composables/share/useShareDisplay'
import { useShareListTable } from '~/composables/share/useShareListTable'
import { LINK_STATUS_OPTIONS, optionLabel } from '~/composables/link/useLinkListTable'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import type { LinkListTableEmit, LinkListTableProps, ShareListRow } from '~/types/link-list-table'

import TrashIcon from '~icons/heroicons/trash'
import AdminListExportButton from '~/components/admin/shared/AdminListExportButton.vue'
import CogIcon from '~icons/heroicons/cog-6-tooth'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import ClipboardDocumentIcon from '~icons/heroicons/clipboard-document'
import QrCodeIcon from '~icons/heroicons/qr-code'
import ArrowTopRightOnSquareIcon from '~icons/heroicons/arrow-top-right-on-square'

const props = withDefaults(defineProps<LinkListTableProps>(), {
  mode: 'admin',
  storageList: () => [],
  activeStorageKey: '',
  active: true,
  embeddedInDialog: false,
  autoFetch: true,
})
const emit = defineEmits<LinkListTableEmit>()

const IGNORE_PASSWORD_OPTIONS = [
  { label: '全部', value: 'all' },
  { label: '是', value: 'yes' },
  { label: '否', value: 'no' },
]

const { displayName, getSharePath } = useShareDisplay()

const {
  tableSize,
  storageOptions,
  loading,
  loadError,
  firstLoadCompleted,
  list,
  qrDialogRef,
  tableRef,
  pagination,
  filters,
  resetFilters,
  fetchList,
  applyFilters,
  getSelectionRows,
  openShare,
  openQrCode,
  deleteShare,
  batchDeleteShares,
  exportShares,
  cleanExpiredLoading,
  handleCleanCommand,
  cleanAllLoading,
  isFolderShare,
  copyMenuShareKey,
  handleCopyMenuVisible,
  handleCopyCommand,
  copyLink,
} = useShareListTable(props, emit)

const keywordPending = ref(false)
const selectedRows = ref<ShareListRow[]>([])

const findStorage = (value: unknown) => storageOptions.value.find((item) => item.key === value)

const filterFields = computed<AdminTableFilterField[]>(() => [
  {
    prop: 'userFilter',
    label: '所属用户',
    empty: null,
    format: formatUserFilter,
  },
  {
    prop: 'storageKey',
    label: '存储源',
    format: (value) => findStorage(value)?.name ?? String(value),
  },
  {
    prop: 'status',
    label: '状态',
    empty: 'all',
    format: (value) => optionLabel(LINK_STATUS_OPTIONS, value),
  },
  {
    prop: 'ignoreFolderPassword',
    label: '忽略文件夹密码',
    empty: 'all',
    format: (value) => optionLabel(IGNORE_PASSWORD_OPTIONS, value),
  },
  { prop: 'createDate', label: '创建时间' },
])

const hasFilters = computed(
  () => countActiveFilters(filters, [...filterFields.value, { prop: 'keyword', label: '' }]) > 0
)

const skeletonColumns = computed<AdminTableSkeletonColumn[]>(() => [
  { width: 40, type: 'checkbox' },
  { minWidth: compact.value ? 140 : 186, type: 'file', lines: combineStorage.value ? 3 : 2 },
  ...(combineStorage.value ? [] : [{ minWidth: 116 }]),
  { minWidth: compact.value ? 100 : 114, type: 'avatar', lines: 2 },
  ...(compact.value ? [] : [{ width: 96 }]),
  { minWidth: compact.value ? 118 : 132, lines: compact.value ? 3 : 2 },
  { width: createdWidth.value, lines: createdWidth.value === 100 ? 3 : 2 },
  { width: 160, lines: 2 },
  { width: 52, type: 'actions', align: 'right' },
])

const shareExpireConfigRef = ref<InstanceType<typeof ShareExpireConfigDialog>>()
const openShareExpireConfig = () => shareExpireConfigRef.value?.openDialog()

const toast = useToast()
const permissionDialogRef = ref<InstanceType<typeof SharePermissionEditDialog>>()
const openBatchPermissionDialog = () => {
  const selectionRows = getSelectionRows()
  const shareKeys = selectionRows.map((item) => item.shareKey).filter(Boolean)
  if (shareKeys.length === 0) {
    toast.warning('请至少选择一条数据')
    return
  }
  permissionDialogRef.value?.openDialog(
    shareKeys,
    shareKeys.length === 1 ? selectionRows[0].permission : null
  )
}
const handlePermissionSaved = () => {
  tableRef.value?.clearSelection()
  fetchList()
}

defineExpose({
  fetchList,
  resetFilters,
  openShareExpireConfig,
  list,
  pagination,
  loading,
  firstLoadCompleted,
})
</script>

<style scoped>
.zf-admin-share-table :deep(.el-table .cell) {
  @apply px-2;
}

.zf-admin-share-table__meta {
  @apply inline-flex min-w-0 flex-wrap items-center gap-1.5;
}
</style>
