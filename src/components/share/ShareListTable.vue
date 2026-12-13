<template>
  <AdminTablePageLayout
    class="share-list-table"
    :embedded="embeddedInDialog"
    :show-tools="false"
    :show-pagination="pagination.total > 0"
  >
    <template #search>
      <AdminTableFilterBar
        :values="filters"
        :fields="filterFields"
        keyword-prop="keyword"
        keyword-placeholder="搜索分享码或名称"
        :loading="loading"
        @apply="applyFilters"
      >
        <template #filters="{ draft }">
          <el-form-item label="存储源">
            <ZPinyinSelect v-model="draft.storageKey" clearable filterable placeholder="全部存储源">
              <el-option
                v-for="item in storageOptions"
                :key="item.key"
                :label="item.name"
                :value="item.key"
              />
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

        <template v-if="canManage" #tools>
          <el-button :icon="DocumentArrowDownIcon" @click="exportShares">导出分享</el-button>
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
      </AdminTableFilterBar>
    </template>

    <div ref="tableWrapperRef" class="share-list-table__body">
      <ListLoadError
        v-if="loadError"
        :message="loadError"
        :has-data="firstLoadCompleted"
        @retry="fetchList()"
      />
      <AdminTableSkeleton
        v-if="!firstLoadCompleted && !loadError"
        :rows="embeddedInDialog ? 6 : 8"
        :columns="skeletonColumns"
        :card-below="cardBelow"
        :header-height="40"
        :row-height="61"
      />
      <ElTablePlus
        v-if="firstLoadCompleted"
        ref="tableRef"
        v-loading="loading"
        :height="tableHeight"
        :max-height="tableMaxHeight"
        :card-below="cardBelow"
        :data="list"
        :size="tableSize"
      >
        <template #empty>
          <ZEmptyState v-if="hasFilters" illustration="filter" compact label="没有符合条件的分享" />
          <ZEmptyState
            v-else
            illustration="share"
            label="还没有分享"
            description="在文件列表中选中文件或文件夹，从菜单选择「创建分享」。"
          />
        </template>
        <ElTableColumnPlus label="分享内容" min-width="204">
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
                <span class="share-list-table__meta">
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
                      preview-short-list-on-mobile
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

        <ElTableColumnPlus label="存储源" min-width="96">
          <template #default="{ row }">
            <span class="block truncate">{{ row.storageName || row.storageKey || '-' }}</span>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="有效期至" width="160">
          <template #default="{ row }">
            <AdminExpiryCell :value="row.expireDate" :expired="row.expired ? true : undefined" />
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="访问" width="64" align="right">
          <template #header>
            <el-tooltip content="统计数据可能有数秒延迟" placement="top">
              <span class="cursor-help">访问</span>
            </el-tooltip>
          </template>
          <template #default="{ row }">
            <span class="tabular-nums">{{ (row.accessCount || 0).toLocaleString() }}</span>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="下载" width="64" align="right">
          <template #header>
            <el-tooltip content="统计数据可能有数秒延迟" placement="top">
              <span class="cursor-help">下载</span>
            </el-tooltip>
          </template>
          <template #default="{ row }">
            <span class="tabular-nums">{{ (row.downloadCount || 0).toLocaleString() }}</span>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="分享权限" min-width="100">
          <template #header>
            <el-tooltip
              content="未允许预览和下载时为仅浏览，访问者只能查看文件列表"
              placement="top"
            >
              <span class="cursor-help">分享权限</span>
            </el-tooltip>
          </template>
          <template #default="{ row }">
            <span class="zf-admin-cell-stack">
              <span
                class="zf-admin-cell-main zf-admin-cell-main--plain"
                :title="formatSharePermission(row.permission)"
              >
                {{ formatSharePermission(row.permission) }}
              </span>
              <span v-if="row.ignoreFolderPassword" class="zf-admin-cell-sub">忽略文件夹密码</span>
            </span>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="创建时间" width="160">
          <template #default="{ row }">
            <AdminTimeCell :value="row.createDate" />
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus v-if="canManage" width="52" align="right" fixed="right">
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
    </div>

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
  </AdminTablePageLayout>
</template>

<script setup lang="ts">
import AdminExpiryCell from '~/components/admin/shared/AdminExpiryCell.vue'
import AdminFileCell from '~/components/admin/shared/AdminFileCell.vue'
import AdminPagination from '~/components/admin/shared/AdminPagination.vue'
import AdminTableFilterBar from '~/components/admin/shared/AdminTableFilterBar.vue'
import AdminTablePageLayout from '~/components/admin/shared/AdminTablePageLayout.vue'
import ListLoadError from '~/components/common/ListLoadError.vue'
import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import ShareEntriesPopover from '~/components/share/ShareEntriesPopover.vue'
import ShareQrCodeDialog from '~/components/share/ShareQrCodeDialog.vue'

import { countActiveFilters } from '~/composables/admin/useAdminTableFilter'
import { LINK_STATUS_OPTIONS, useLinkListFilterFields } from '~/composables/link/useLinkListTable'
import { useShareDisplay } from '~/composables/share/useShareDisplay'
import { useShareListTable } from '~/composables/share/useShareListTable'
import { dateValueFormat, defaultTime, shortcuts } from '~/utils'
import { formatSharePermission } from '~/utils/share-permission'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import type { LinkListTableEmit, LinkListTableProps } from '~/types/link-list-table'

import TrashIcon from '~icons/heroicons/trash'
import DocumentArrowDownIcon from '~icons/heroicons/document-arrow-down'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import ClipboardDocumentIcon from '~icons/heroicons/clipboard-document'
import QrCodeIcon from '~icons/heroicons/qr-code'
import ArrowTopRightOnSquareIcon from '~icons/heroicons/arrow-top-right-on-square'

const props = withDefaults(defineProps<LinkListTableProps>(), {
  mode: 'user',
  storageList: () => [],
  activeStorageKey: '',
  active: true,
  embeddedInDialog: false,
  autoFetch: true,
})
const emit = defineEmits<LinkListTableEmit>()

const { displayName, getSharePath } = useShareDisplay()

const {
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
  qrDialogRef,
  tableRef,
  pagination,
  filters,
  resetFilters,
  fetchList,
  applyFilters,
  openShare,
  openQrCode,
  deleteShare,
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

const filterFields = useLinkListFilterFields(storageOptions)

const hasFilters = computed(
  () => countActiveFilters(filters, [...filterFields.value, { prop: 'keyword', label: '' }]) > 0
)

const cardBelow = computed(() => (canManage.value ? 900 : 848))
const skeletonColumns = computed<AdminTableSkeletonColumn[]>(() => [
  { minWidth: 204, type: 'file' },
  { minWidth: 96 },
  { width: 160, lines: 2 },
  { width: 64, align: 'right' },
  { width: 64, align: 'right' },
  { minWidth: 100 },
  { width: 160, lines: 2 },
  ...(canManage.value
    ? [
        {
          width: 52,
          type: 'actions' as const,
          align: 'right' as const,
          label: false,
          hoverActions: true,
          fixed: 'right' as const,
        },
      ]
    : []),
])

defineExpose({
  fetchList,
  resetFilters,
  list,
  pagination,
  loading,
  firstLoadCompleted,
})
</script>

<style scoped>
.share-list-table__body {
  @apply flex min-h-0 flex-1 flex-col overflow-hidden;
}

.share-list-table__meta {
  @apply inline-flex min-w-0 items-center gap-1.5;
}
</style>
