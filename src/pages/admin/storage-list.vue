<template>
  <div class="page-container flex min-h-full flex-col">
    <AdminSettingLayout>
      <AdminPageHeader title="存储源管理">
        <template v-if="licenseMaxStorages != null && storageTotalCount != null" #badge>
          <ZStatusBadge :type="isStorageLimitReached ? 'warning' : 'neutral'" size="sm">
            已用 {{ storageTotalCount }} / {{ licenseMaxStorages }}
          </ZStatusBadge>
        </template>
        <template #action>
          <a
            class="link inline-flex items-center text-sm font-medium"
            target="_blank"
            href="https://docs.zfile.vip/category/%E5%AD%98%E5%82%A8%E6%BA%90%E7%A4%BA%E4%BE%8B%E9%85%8D%E7%BD%AE"
            >查看配置文档 <i-heroicons-arrow-up-right class="ml-1 h-4 w-4" aria-hidden="true"
          /></a>
        </template>
      </AdminPageHeader>

      <ZInfoCard
        v-if="isStorageLimitReached && storageQuotaNotice"
        type="warning"
        :title="storageQuotaNotice.title"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span>{{ storageQuotaNotice.description }}</span>
          <el-button
            v-if="isProEdition"
            type="primary"
            link
            size="small"
            @click="router.push('/admin/license')"
          >
            前往授权管理
          </el-button>
        </div>
      </ZInfoCard>

      <div class="filter-bar">
        <div class="filter-group">
          <ZFilterSegment
            v-model="statusFilter"
            :options="statusFilterOptions"
            aria-label="存储状态筛选"
          />

          <ZFilterSegment
            v-model="healthFilter"
            :options="healthFilterOptions"
            aria-label="健康状态筛选"
          />

          <ZPinyinSelect
            v-if="storageTypeOptions.length > 1"
            v-model="typeFilter"
            placeholder="存储类型"
            :size="filterControlSize"
            class="type-select"
            clearable
            filterable
            @clear="typeFilter = 'all'"
          >
            <el-option label="全部类型" value="all" />
            <el-option
              v-for="type in storageTypeOptions"
              :key="type.key"
              :label="type.description"
              :value="type.key"
            >
              <span class="flex items-center gap-2">
                <AdminStorageTypeIcon :type="type.key" />
                <span>{{ type.description }}</span>
              </span>
            </el-option>
          </ZPinyinSelect>
        </div>

        <div class="search-container">
          <el-input
            v-model="searchKey"
            placeholder="搜索名称 / 备注 / 类型，支持拼音"
            :prefix-icon="MagnifyingGlassIcon"
            :size="filterControlSize"
            class="zf-input--comfortable"
            clearable
          />
        </div>
      </div>

      <ListLoadError
        v-if="loadError"
        :message="loadError"
        :has-data="loaded && storageList.length > 0"
        @retry="init"
      />
      <ul v-if="!loaded && !loadError" role="list" class="storage-grid">
        <li v-for="i in 6" :key="i" class="storage-card pointer-events-none animate-pulse">
          <div class="card-header">
            <div class="h-5 w-14 rounded-full bg-border"></div>
            <div class="h-7 w-16 rounded-zf-md bg-zf-tile"></div>
          </div>
          <div class="card-body">
            <div class="card-icon rounded-zf-lg bg-zf-tile"></div>
            <div class="mb-1.5 flex h-6 items-center">
              <div class="h-4 w-28 rounded-zf-sm bg-border"></div>
            </div>
            <div class="mb-4 flex h-10 items-start pt-1">
              <div class="h-3 w-40 rounded-zf-sm bg-zf-tile"></div>
            </div>
            <div class="mt-auto h-[26px] w-16 rounded-zf-md bg-border"></div>
          </div>
        </li>
      </ul>

      <ul
        v-if="loaded && (!loadError || storageList.length)"
        ref="storageGridRef"
        v-loading="loading"
        role="list"
        class="storage-grid"
      >
        <li v-if="storageList.length === 0" class="col-span-full">
          <ZEmptyState label="还没有存储源" illustration="storage">
            <el-button
              type="primary"
              :disabled="isStorageLimitReached"
              :title="isStorageLimitReached ? addStorageLimitTooltip : undefined"
              data-guide-storage
              @click="handleAddStorage"
            >
              添加存储源
            </el-button>
          </ZEmptyState>
        </li>
        <li
          v-else-if="isListFiltered && storageListSearchResult.length === 0"
          class="col-span-full"
        >
          <ZEmptyState
            illustration="filter"
            compact
            label="没有匹配的存储源"
            description="调整搜索或筛选条件后重试"
          />
        </li>
        <li
          v-for="storage in storageListSearchResult"
          :key="storage.id"
          :class="[
            'storage-card group',
            {
              'is-disabled': !storage.enable,
              'is-abnormal': storage.enable && getStorageIssues(storage).length > 0,
            },
          ]"
          data-storage-sort-item
          @dblclick="editStorage(storage)"
        >
          <div class="card-header">
            <div class="status-row">
              <ZStatusBadge
                v-if="!storage.enable"
                type="neutral"
                dot
                clickable
                :aria-label="`启用存储源 ${storage.name}`"
                title="启用存储源"
                @click="switchEnableStatus(storage)"
              >
                停用
              </ZStatusBadge>
              <ZStatusBadge v-else-if="getStorageIssues(storage).length" type="danger" dot>
                异常
              </ZStatusBadge>
              <ZStatusBadge
                v-else
                type="success"
                class="dark:opacity-80"
                dot
                clickable
                :aria-label="`停用存储源 ${storage.name}`"
                title="停用存储源"
                @click="switchEnableStatus(storage)"
              >
                启用
              </ZStatusBadge>
              <ZStatusBadge v-if="isDefaultStorage(storage)" type="primary"> 默认 </ZStatusBadge>
            </div>

            <div class="actions-area">
              <ExtensionSlot name="admin.storage-list.card-action" :storage="storage" />
              <button
                type="button"
                class="zf-btn-action action-btn"
                title="前台打开"
                :aria-label="`前台打开${storage.name}`"
                @click.stop="openStorage(storage.key)"
              >
                <i-material-symbols-open-in-new class="text-base" aria-hidden="true" />
              </button>

              <el-dropdown
                trigger="click"
                popper-class="rounded-zf-lg"
                @command="handleStorageOperator"
              >
                <button
                  type="button"
                  class="zf-btn-action action-btn"
                  :aria-label="`${storage.name}更多操作`"
                >
                  <i-material-symbols-more-horiz class="text-lg" aria-hidden="true" />
                </button>
                <template #dropdown>
                  <el-dropdown-menu class="p-1.5">
                    <el-dropdown-item :icon="PencilIcon" :command="{ operator: 'edit', storage }"
                      >编辑配置</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-if="!storage.enable"
                      :icon="PlayCircleIcon"
                      :command="{ operator: 'enable', storage }"
                      class="text-success [--el-dropdown-menuItem-hover-color:rgb(var(--zf-text-success-rgb))]"
                      >启用存储</el-dropdown-item
                    >
                    <el-dropdown-item
                      v-else
                      :icon="PauseCircleIcon"
                      :command="{ operator: 'enable', storage }"
                      class="text-warning [--el-dropdown-menuItem-hover-color:rgb(var(--zf-text-warning-rgb))]"
                      >停用存储</el-dropdown-item
                    >
                    <div class="my-1 border-t border-border-light"></div>
                    <el-dropdown-item
                      :icon="LockOpenIcon"
                      :command="{ operator: 'permissionManager', storage }"
                    >
                      权限管理
                    </el-dropdown-item>
                    <el-dropdown-item
                      :icon="DocumentTextIcon"
                      :disabled="!storage.enable"
                      :command="{ operator: 'readmeManager', storage }"
                      >目录文档</el-dropdown-item
                    >
                    <el-dropdown-item
                      :icon="EyeSlashIcon"
                      :disabled="!storage.enable"
                      :command="{ operator: 'filterManager', storage }"
                      >文件过滤</el-dropdown-item
                    >
                    <el-dropdown-item
                      :icon="KeyIcon"
                      :disabled="!storage.enable"
                      :command="{ operator: 'pwdManager', storage }"
                      >密码设置</el-dropdown-item
                    >
                    <div class="my-1 border-t border-border-light"></div>
                    <el-dropdown-item
                      :icon="ClipboardDocumentIcon"
                      :disabled="isStorageLimitReached"
                      :command="{ operator: 'copy', storage }"
                      >复制配置</el-dropdown-item
                    >
                    <div class="my-1 border-t border-border-light"></div>
                    <el-dropdown-item
                      :icon="TrashIcon"
                      :command="{ operator: 'delete', storage }"
                      class="text-danger [--el-dropdown-menuItem-hover-color:rgb(var(--zf-text-danger-rgb))] [--el-dropdown-menuItem-hover-fill:var(--el-color-danger-light-9)]"
                      >删除</el-dropdown-item
                    >
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </div>

          <div class="card-body">
            <div class="card-icon-wrap">
              <AdminStorageTypeIcon
                class="card-icon"
                :type="storage.type.key"
                :label="storage.type.description"
                :inactive="storage.enable === false"
                tile
              />
              <ExtensionSlot name="admin.storage-list.card-icon-badge" :storage="storage" />
            </div>

            <h3 class="card-title" :title="storage.name">
              <button
                type="button"
                class="card-title-btn"
                data-guide-storage
                :aria-label="`编辑存储源${storage.name}`"
                @click="editStorage(storage)"
              >
                {{ storage.name }}
              </button>
            </h3>

            <div v-if="storage.enable && getStorageIssues(storage).length" class="card-issue">
              <span class="card-issue__text">
                {{ getStorageIssues(storage)[0].title }}：{{ getStorageIssues(storage)[0].msg }}
              </span>
              <el-popover
                placement="top"
                :width="280"
                trigger="click"
                popper-class="overflow-hidden [--el-popover-border-radius:var(--zf-radius-lg)] [--el-popover-padding:0px]"
              >
                <template #reference>
                  <button
                    type="button"
                    class="card-issue__action"
                    :aria-label="`处理${storage.name}的异常`"
                    @click.stop
                    @dblclick.stop
                  >
                    处理
                  </button>
                </template>
                <div
                  v-for="issue in getStorageIssues(storage)"
                  :key="issue.title"
                  class="border-b border-border-light last:border-b-0"
                >
                  <div class="token-popover-header error">
                    <i-clarity-error-standard-solid class="text-lg" />
                    {{ issue.title }}
                  </div>
                  <div class="token-popover-body">
                    <div v-if="issue.time" class="zf-kv-row">
                      <span class="zf-kv-row__label">上次检查</span>
                      <span class="zf-kv-row__value">{{ issue.time }}</span>
                    </div>
                    <div class="zf-inline-error">{{ issue.msg }}</div>
                  </div>
                </div>
                <div class="flex justify-end px-4 py-3">
                  <el-button type="primary" size="small" @click="editStorage(storage)">
                    编辑配置
                  </el-button>
                </div>
              </el-popover>
            </div>
            <p v-else-if="storage.mountPath" class="card-desc" :title="storage.mountPath">
              挂载到 {{ storage.mountPath === '/' ? '首页' : storage.mountPath }}
            </p>
            <p v-else class="card-desc" :title="storage.remark || undefined">
              {{ storage.remark || '暂无描述信息' }}
            </p>

            <ZStatusBadge type="neutral" size="md" class="card-type">
              {{ storage.type.description }}
            </ZStatusBadge>
          </div>
        </li>

        <li v-if="storageList.length > 0" class="add-card-cell">
          <button
            type="button"
            class="add-card group"
            :class="{ 'is-disabled': isStorageLimitReached }"
            :disabled="isStorageLimitReached"
            :title="isStorageLimitReached ? addStorageLimitTooltip : '添加存储源'"
            :aria-label="isStorageLimitReached ? addStorageLimitTooltip : '添加存储源'"
            @click="handleAddStorage"
          >
            <span class="add-icon-wrapper">
              <i-heroicons-plus class="h-6 w-6" aria-hidden="true" />
            </span>
            <span class="add-text">
              {{ isStorageLimitReached ? '已达免费版上限' : '添加存储源' }}
            </span>
            <span v-if="isStorageLimitReached && licenseMaxStorages != null" class="add-subtext">
              最多 {{ licenseMaxStorages }} 个存储源，升级 Pro / Max 版解除限制
            </span>
          </button>
        </li>
      </ul>
    </AdminSettingLayout>
  </div>
  <StorageCopyDialog @close="init"></StorageCopyDialog>
</template>

<script setup lang="ts">
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'
import type { ZFilterSegmentOption } from '~/components/ZFilterSegment.vue'
import StorageCopyDialog from '~/components/admin/storage/StorageCopyDialog.vue'
import ZInfoCard from '~/components/ZInfoCard.vue'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import useEdition from '~/composables/useEdition'
import {
  buildQuotaLimitTooltip,
  buildResourceQuotaNotice,
  isQuotaReached,
} from '~/utils/resource-quota'

let router = useRouter()
import ListLoadError from '~/components/common/ListLoadError.vue'
import useStorageList from '~/composables/admin/storage/storage-list'
import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'
import { loadViewConfigReq, patchViewSettingReq } from '~/api/admin/admin-setting'
import PencilIcon from '~icons/heroicons/pencil'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'
import TrashIcon from '~icons/heroicons/trash'
import KeyIcon from '~icons/heroicons/key'
import LockOpenIcon from '~icons/heroicons/lock-open'
import PauseCircleIcon from '~icons/heroicons/pause-circle'
import PlayCircleIcon from '~icons/heroicons/play-circle'
import EyeSlashIcon from '~icons/heroicons/eye-slash'
import DocumentTextIcon from '~icons/heroicons/document-text'
import ClipboardDocumentIcon from '~icons/heroicons/clipboard-document'
import { isMobile } from '~/utils'
import type { StorageStatusInfo } from '~/types/admin/storage'
const storageGridRef = ref<HTMLElement | null>(null)
const toast = useToast()
const { isProEdition, licenseMaxStorages } = useEdition()
const {
  init,
  loading,
  loaded,
  loadError,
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
  editStorage,
  addStorage,
  switchEnableStatus,
} = useStorageList(router, storageGridRef)

const storageTotalCount = computed(() =>
  !loaded.value || loadError.value ? null : storageList.value.length
)
const isStorageLimitReached = computed(() =>
  isQuotaReached(storageTotalCount.value, licenseMaxStorages.value)
)
const storageQuotaNotice = computed(() => {
  if (storageTotalCount.value == null || licenseMaxStorages.value == null) return null
  return buildResourceQuotaNotice('存储源', storageTotalCount.value, licenseMaxStorages.value)
})
const addStorageLimitTooltip = computed(() =>
  licenseMaxStorages.value != null
    ? buildQuotaLimitTooltip('存储源', licenseMaxStorages.value, '新增')
    : ''
)
const copyStorageLimitTooltip = computed(() =>
  licenseMaxStorages.value != null
    ? buildQuotaLimitTooltip('存储源', licenseMaxStorages.value, '复制')
    : ''
)
const handleAddStorage = () => {
  if (isStorageLimitReached.value) {
    toast.warning(addStorageLimitTooltip.value)
    return
  }
  addStorage()
}
const handleStorageOperator = (command: Parameters<typeof handleOperator>[0]) => {
  if (command.operator === 'copy' && isStorageLimitReached.value) {
    toast.warning(copyStorageLimitTooltip.value)
    return
  }
  handleOperator(command)
}

const statusFilterOptions: ZFilterSegmentOption[] = [
  { label: '全部', value: 'all' },
  { label: '启用', value: 'enabled', dot: 'bg-success' },
  { label: '停用', value: 'disabled', dot: 'bg-placeholder' },
]

const healthFilterOptions = computed<ZFilterSegmentOption[]>(() => [
  { label: '全部', value: 'all' },
  { label: '正常', value: 'normal', variant: 'success' },
  {
    label: '异常',
    value: 'abnormal',
    variant: 'danger',
    badge: abnormalCount.value > 0 ? abnormalCount.value : undefined,
  },
])

const filterControlSize = computed(() => (isMobile.value ? 'large' : undefined))

const { configData: siteSetting } = useAdminConfigPage(
  loadViewConfigReq,
  patchViewSettingReq,
  undefined,
  {
    cacheKey: 'admin-config-view',
  }
)

type StorageIssue = { title: string; msg: string; time?: string }
const getStorageIssues = (storage: {
  initializationInfo?: StorageStatusInfo | null
  refreshTokenInfo?: StorageStatusInfo | null
}): StorageIssue[] => {
  const issues: StorageIssue[] = []
  if (storage.initializationInfo?.success === false) {
    issues.push({ title: '初始化失败', msg: storage.initializationInfo.msg || '未知错误' })
  }
  if (storage.refreshTokenInfo?.success === false) {
    issues.push({
      title: 'Token 刷新失败',
      msg: storage.refreshTokenInfo.msg || '未知错误',
      time: storage.refreshTokenInfo.lastRefreshTime,
    })
  }
  return issues
}

const showDefaultStorageTag = computed(() => {
  return (
    siteSetting.value?.rootViewMode === 'first' &&
    !searchKey.value &&
    statusFilter.value === 'all' &&
    healthFilter.value === 'all' &&
    typeFilter.value === 'all'
  )
})

const defaultStorageId = computed(() => {
  if (!showDefaultStorageTag.value) {
    return undefined
  }

  const enabled = storageListSearchResult.value.filter((item) => item.enable)
  if (enabled.some((item) => item.mountPath))
    return enabled.find((item) => item.mountPath === '/')?.id
  return enabled[0]?.id
})

const isDefaultStorage = (storage: { id: string | number }) => {
  return defaultStorageId.value !== undefined && defaultStorageId.value === storage.id
}

onMounted(() => {
  init()
})

const openStorage = (key: string) => {
  window.open(`/${key}`)
}
</script>

<style scoped lang="scss">
@use '../../components/admin/storage/setting-dropdown' as sd;

.page-container {
  .filter-bar {
    @apply mb-6 flex flex-col gap-3;

    @screen sm {
      @apply flex-row items-center justify-between;
    }

    .filter-group {
      @apply flex flex-col gap-2;

      @screen sm {
        @apply flex-row flex-wrap items-center;
      }
    }

    .type-select {
      @apply w-full;

      @screen sm {
        @apply w-36;
      }
    }

    .search-container {
      @apply w-full;

      @screen sm {
        @apply w-72;
      }
    }
  }

  .storage-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 264px), 1fr));
    @apply items-stretch gap-4 pb-8;

    @screen sm {
      @apply gap-6 pb-10;
    }

    .storage-card,
    .add-card-cell {
      @apply min-h-[224px] sm:min-h-[260px];
    }

    .storage-card {
      @apply relative flex flex-col rounded-zf-xl border border-zf-edge bg-surface shadow-zf-card transition-[transform,border-color,box-shadow] duration-300 ease-out hover:border-zp/50 hover:shadow-zf-card-hover motion-safe:hover:-translate-y-0.5 motion-reduce:transition-none;

      &.is-disabled {
        @apply border-dashed bg-zf-tile;

        .card-title {
          @apply text-secondary;
        }
      }

      &.is-abnormal {
        @apply border-danger/55 ring-4 ring-danger/10;
      }

      .card-header {
        @apply relative z-20 flex w-full items-center justify-between py-3 pl-3 pr-2 sm:py-4 sm:pl-4 sm:pr-3;

        .status-row {
          @apply flex min-w-0 items-center gap-1.5;
        }

        .actions-area {
          @apply flex items-center;
        }

        .action-btn {
          @apply flex h-8 w-8 items-center justify-center rounded-zf-md text-secondary transition-colors hover:bg-zf-hover hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp sm:h-7 sm:w-7;
        }
      }

      .card-body {
        @apply flex w-full flex-1 flex-col items-center px-4 pb-4 text-center sm:px-5 sm:pb-5;
      }

      .card-icon-wrap {
        @apply relative mb-3 inline-flex sm:mb-4;
      }

      .card-icon {
        @apply h-16 w-16;
      }

      .card-title {
        @apply mb-1.5 w-full truncate px-2 text-sm font-bold text-primary sm:text-base;

        .card-title-btn {
          @apply max-w-full truncate rounded-zf-sm outline-none;

          &::after {
            content: '';
            @apply absolute inset-0 z-10 rounded-zf-xl;
          }

          &:focus-visible::after {
            @apply outline outline-2 -outline-offset-2 outline-zp;
          }
        }
      }

      .card-desc {
        @apply mb-4 line-clamp-2 min-h-[2.5rem] w-full text-xs leading-5 text-secondary;
      }

      .card-type {
        @apply mt-auto;
      }

      .card-issue {
        @apply relative z-20 mb-4 flex min-h-[2.5rem] w-full items-start justify-center gap-1.5 text-xs leading-5 text-danger;

        .card-issue__text {
          @apply min-w-0 truncate;
        }

        .card-issue__action {
          @apply shrink-0 font-semibold leading-5 underline underline-offset-2 outline-none focus-visible:rounded-zf-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-danger;
        }
      }
    }

    .add-card {
      @apply flex h-full w-full cursor-pointer flex-col items-center justify-center rounded-zf-xl border-2 border-dashed border-border-dark bg-transparent outline-none transition-colors duration-300 hover:border-zp hover:bg-zp/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-zp;

      .add-icon-wrapper {
        @apply mb-2.5 flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-border-dark shadow-sm transition-[border-color,color] duration-300 group-hover:border-zp group-hover:text-zp sm:mb-3 sm:h-14 sm:w-14;
      }

      .add-text {
        @apply text-sm font-bold text-secondary transition-colors group-hover:text-zp sm:text-base;
      }

      .add-subtext {
        @apply mt-1.5 px-4 text-center text-xs leading-5 text-placeholder;
      }

      &.is-disabled {
        @apply cursor-not-allowed border-border-light bg-zf-tile hover:border-border-light hover:bg-zf-tile;

        .add-icon-wrapper {
          @apply border-border-light text-placeholder shadow-none group-hover:border-border-light group-hover:text-placeholder;
        }

        .add-text {
          @apply text-placeholder group-hover:text-placeholder;
        }
      }
    }
  }
}

.token-popover-header {
  @include sd.status-popover-header;
}

.token-popover-body {
  @include sd.status-popover-body;
}

.home-view-item {
  @apply flex w-full flex-col gap-0.5 py-1.5;

  .home-view-item-row {
    @apply flex items-center justify-between gap-3;
  }

  .home-view-item-title {
    @apply text-sm font-medium text-regular;

    &.is-active {
      @apply text-zp;
    }
  }

  .home-view-item-desc {
    @apply max-w-[16rem] whitespace-normal text-xs leading-relaxed text-placeholder;
  }
}
</style>

<style lang="scss">
.zf-home-view-popper.el-popper {
  .el-dropdown-menu {
    padding: 4px;
  }

  .el-dropdown-menu__item {
    align-items: flex-start;
    border-radius: var(--zf-radius-sm);
    line-height: 1.4;
    padding: 6px 10px;
  }
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 存储源管理
</route>
