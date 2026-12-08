<template>
  <AdminTablePageLayout
    class="user-short-link-list"
    :embedded="embeddedInDialog"
    :show-tools="false"
    :show-pagination="pagination.total > 0"
  >
    <template #search>
      <AdminTableFilterBar
        :values="filters"
        :fields="filterFields"
        keyword-prop="keyword"
        keyword-placeholder="搜索文件名或短链 Key"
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
          <el-button :icon="ClockIcon" :loading="clearingExpired" @click="handleDeleteExpiredLinks">
            清理过期短链
          </el-button>
        </template>
      </AdminTableFilterBar>
    </template>

    <div ref="tableWrapperRef" class="user-short-link-list__body">
      <ListLoadError
        v-if="loadError"
        :message="loadError"
        :has-data="firstLoadCompleted"
        @retry="fetchList()"
      />
      <AdminTableSkeleton
        v-if="!firstLoadCompleted && !loadError"
        :rows="embeddedInDialog ? 6 : 8"
        :row-height="59"
        :header-height="40"
        :columns="skeletonColumns"
      />
      <ElTablePlus
        v-if="firstLoadCompleted"
        v-loading="loading"
        :data="list"
        :height="tableHeight"
        :max-height="tableMaxHeight"
        :size="tableSize"
      >
        <template #empty>
          <ZEmptyState v-if="hasFilters" illustration="filter" compact label="没有符合条件的短链" />
          <ZEmptyState
            v-else
            illustration="link"
            label="还没有短链"
            description="在文件列表中选中文件，从菜单选择「获取链接 → 生成短链」。"
          />
        </template>
        <ElTableColumnPlus label="短链 Key" min-width="150">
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
        </ElTableColumnPlus>
        <ElTableColumnPlus label="文件" min-width="260">
          <template #default="{ row }">
            <AdminFileCell :path="row.url" />
          </template>
        </ElTableColumnPlus>
        <ElTableColumnPlus label="存储源" min-width="130">
          <template #default="{ row }">
            <span class="block truncate">{{ row.storageName || '-' }}</span>
          </template>
        </ElTableColumnPlus>
        <ElTableColumnPlus label="过期时间" width="160">
          <template #default="{ row }">
            <AdminExpiryCell :value="row.expireDate" :expired="row.expired" />
          </template>
        </ElTableColumnPlus>
        <ElTableColumnPlus label="创建时间" width="160">
          <template #default="{ row }">
            <AdminTimeCell :value="row.createDate" />
          </template>
        </ElTableColumnPlus>
        <ElTableColumnPlus v-if="canManage" width="64" align="right" fixed="right">
          <template #default="{ row }">
            <div class="zf-admin-row-actions zf-admin-row-actions--hover">
              <el-popconfirm
                title="确定删除该短链？"
                confirm-button-text="删除"
                confirm-button-type="danger"
                cancel-button-text="取消"
                @confirm="deleteShortLink(row.id)"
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
import ZCopyButton from '~/components/ZCopyButton.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import MessageBox from '~/components/messageBox/messageBox'
import { dateValueFormat, defaultTime, shortcuts } from '~/utils'
import {
  deleteExpiredUserShortLinksReq,
  deleteUserShortLinkReq,
  getUserShortLinkListReq,
} from '~/api/home/short-link'
import { countActiveFilters } from '~/composables/admin/useAdminTableFilter'
import {
  LINK_STATUS_OPTIONS,
  useLinkListFilterFields,
  useLinkListTable,
} from '~/composables/link/useLinkListTable'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import type { ShortLinkItem } from '~/types/short-link'
import type { LinkListTableEmit, LinkListTableProps } from '~/types/link-list-table'
import ClockIcon from '~icons/heroicons/clock'
import TrashIcon from '~icons/heroicons/trash'

const toast = useToast()

const props = withDefaults(defineProps<LinkListTableProps>(), {
  mode: 'user',
  storageList: () => [],
  activeStorageKey: '',
  active: true,
  embeddedInDialog: false,
  autoFetch: true,
})
const emit = defineEmits<LinkListTableEmit>()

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
  pagination,
  filters,
  resetFilters,
  fetchList,
  applyFilters,
} = useLinkListTable<ShortLinkItem, ShortLinkItem>(props, emit, {
  fetcher: getUserShortLinkListReq,
  normalize: (item) => ({
    ...item,
    shortLink: item.shortLink || '',
    expired: Boolean(item.expired),
    createDate: item.createDate || '',
    expireDate: item.expireDate || '',
  }),
  pathField: 'url',
  requireLogin: true,
})

const filterFields = useLinkListFilterFields(storageOptions)

const hasFilters = computed(
  () => countActiveFilters(filters, [...filterFields.value, { prop: 'keyword', label: '' }]) > 0
)

const skeletonColumns = computed<AdminTableSkeletonColumn[]>(() => [
  { minWidth: 150, lines: 2 },
  { minWidth: 260, type: 'file' },
  { minWidth: 130 },
  { width: 160, lines: 2 },
  { width: 160, lines: 2 },
  ...(canManage.value
    ? [
        {
          width: 64,
          type: 'actions' as const,
          align: 'right' as const,
          label: false,
          hoverActions: true,
          fixed: 'right' as const,
        },
      ]
    : []),
])

const shortLinkPath = (link?: string) => {
  if (!link) return ''
  try {
    return new URL(link).pathname
  } catch {
    return link
  }
}

const deleteShortLink = (id: number) => {
  deleteUserShortLinkReq(id).then(() => {
    toast.success('删除成功')
    fetchList()
  })
}

const clearingExpired = ref(false)
const handleDeleteExpiredLinks = () => {
  if (clearingExpired.value) {
    return
  }

  MessageBox.confirm('确认清理当前用户已过期的短链？', '清理过期短链', {
    confirmButtonText: '清理',
    cancelButtonText: '取消',
    type: 'warning',
    danger: true,
  })
    .then(() => {
      clearingExpired.value = true
      return deleteExpiredUserShortLinksReq().then((res) => {
        const deletedCount = Number(res?.data ?? 0)
        toast.success(`已清理 ${deletedCount} 条过期短链`)
        return fetchList({ resetPage: false })
      })
    })
    .finally(() => {
      clearingExpired.value = false
    })
}

defineExpose({
  fetchList,
  resetFilters,
})
</script>

<style scoped>
.user-short-link-list__body {
  @apply flex min-h-0 flex-1 flex-col overflow-hidden;
}
</style>
