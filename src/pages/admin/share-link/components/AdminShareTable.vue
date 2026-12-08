<template>
  <AdminTablePageLayout :show-tools="false" :show-pagination="pagination.total > 0">
    <template #search>
      <AdminTableFilterBar
        :values="filters"
        :fields="filterFields"
        keyword-prop="keyword"
        keyword-placeholder="搜索分享码或名称"
        :selected-count="selectedRows.length"
        :loading="loading"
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
              :value-format="dateValueFormat"
              :default-time="defaultTime"
              :shortcuts="shortcuts"
              range-separator="至"
              start-placeholder="开始时间"
              end-placeholder="结束时间"
              :editable="false"
            />
          </el-form-item>
        </template>

        <template #tools>
          <el-button :icon="DocumentArrowDownIcon" @click="exportShares">导出分享</el-button>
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
    <AdminTableSkeleton
      v-if="!firstLoadCompleted && !loadError"
      :rows="8"
      :row-height="66"
      :columns="skeletonColumns"
    />
    <ElTablePlus
      v-if="firstLoadCompleted"
      ref="tableRef"
      v-loading="loading"
      :data="list"
      :size="tableSize"
      @selection-change="selectedRows = $event"
    >
      <template #empty>
        <ZEmptyState v-if="hasFilters" illustration="filter" compact label="没有符合条件的分享" />
        <ZEmptyState v-else illustration="share" label="还没有分享" />
      </template>
      <ElTableColumnPlus type="selection" width="44" />
      <ElTableColumnPlus label="分享内容" min-width="300">
        <template #default="{ row }">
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
                  trigger="hover"
                  placement="bottom-start"
                  @command="(command: string) => handleCopyCommand(command, row)"
                  @visible-change="handleCopyMenuVisible($event, row)"
                >
                  <button
                    type="button"
                    class="zf-icon-btn zf-admin-cell-tool"
                    aria-label="复制分享链接"
                    @click.stop="copyLink(row)"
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
        </template>
      </ElTableColumnPlus>

      <ElTableColumnPlus label="所属用户" min-width="140">
        <template #default="{ row }">
          <AdminUserCell :name="row.nickname || row.username">
            <template v-if="row.nickname && row.username && row.nickname !== row.username" #sub>
              <span class="font-mono">{{ row.username }}</span>
            </template>
          </AdminUserCell>
        </template>
      </ElTableColumnPlus>

      <ElTableColumnPlus label="存储源" min-width="150">
        <template #default="{ row }">
          <span class="zf-admin-cell-identity">
            <AdminStorageTypeIcon
              :type="findStorage(row.storageKey)?.type?.key"
              :inactive="findStorage(row.storageKey)?.enable === false"
            />
            <span class="truncate">{{ row.storageName || row.storageKey || '-' }}</span>
          </span>
        </template>
      </ElTableColumnPlus>

      <ElTableColumnPlus label="有效期至" min-width="175">
        <template #default="{ row }">
          <AdminExpiryCell :value="row.expireDate" :expired="row.expired ? true : undefined" />
        </template>
      </ElTableColumnPlus>

      <ElTableColumnPlus label="访问" width="88" align="right">
        <template #header>
          <el-tooltip content="统计数据可能有数秒延迟" placement="top">
            <span class="cursor-help">访问</span>
          </el-tooltip>
        </template>
        <template #default="{ row }">
          <span class="tabular-nums">{{ (row.accessCount || 0).toLocaleString() }}</span>
        </template>
      </ElTableColumnPlus>

      <ElTableColumnPlus label="下载" width="88" align="right">
        <template #header>
          <el-tooltip content="统计数据可能有数秒延迟" placement="top">
            <span class="cursor-help">下载</span>
          </el-tooltip>
        </template>
        <template #default="{ row }">
          <span class="tabular-nums">{{ (row.downloadCount || 0).toLocaleString() }}</span>
        </template>
      </ElTableColumnPlus>

      <ElTableColumnPlus label="分享权限" min-width="170">
        <template #default="{ row }">
          <AdminSharePermissionCell :row="row" @saved="fetchList()" />
        </template>
      </ElTableColumnPlus>

      <ElTableColumnPlus label="创建时间" width="160">
        <template #default="{ row }">
          <AdminTimeCell :value="row.createDate" />
        </template>
      </ElTableColumnPlus>

      <ElTableColumnPlus width="64" align="right" fixed="right">
        <template #default="{ row }">
          <div class="zf-admin-row-actions zf-admin-row-actions--hover">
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
            </el-popconfirm>
          </div>
        </template>
      </ElTableColumnPlus>
    </ElTablePlus>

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
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import AdminUserCell from '~/components/admin/shared/AdminUserCell.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import ShareQrCodeDialog from '~/components/share/ShareQrCodeDialog.vue'
import ShareExpireConfigDialog from '~/components/share/ShareExpireConfigDialog.vue'
import SharePermissionEditDialog from '~/components/share/SharePermissionEditDialog.vue'
import AdminSharePermissionCell from './AdminSharePermissionCell.vue'
import ShareEntriesPopover from '~/components/share/ShareEntriesPopover.vue'

import { countActiveFilters } from '~/composables/admin/useAdminTableFilter'
import { useShareDisplay } from '~/composables/share/useShareDisplay'
import { useShareListTable } from '~/composables/share/useShareListTable'
import { LINK_STATUS_OPTIONS, optionLabel } from '~/composables/link/useLinkListTable'
import { dateValueFormat, defaultTime, shortcuts } from '~/utils'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import type { LinkListTableEmit, LinkListTableProps, ShareListRow } from '~/types/link-list-table'

import TrashIcon from '~icons/heroicons/trash'
import DocumentArrowDownIcon from '~icons/heroicons/document-arrow-down'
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

const skeletonColumns: AdminTableSkeletonColumn[] = [
  { width: 44, type: 'checkbox' },
  { minWidth: 300, type: 'file' },
  { minWidth: 140, type: 'avatar', lines: 2 },
  { minWidth: 150 },
  { minWidth: 175, lines: 2 },
  { width: 88, align: 'right' },
  { width: 88, align: 'right' },
  { minWidth: 170, lines: 2 },
  { width: 160, lines: 2 },
  { width: 64, type: 'actions', align: 'right', label: false, hoverActions: true },
]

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
.zf-admin-share-table__meta {
  @apply inline-flex min-w-0 items-center gap-1.5;
}
</style>
