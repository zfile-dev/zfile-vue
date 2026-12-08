<template>
  <div class="flex h-full flex-col">
    <AdminSettingLayout>
      <AdminPageHeader title="登录日志">
        <template #action>
          <el-dropdown trigger="click" :disabled="!loginLogMode" @command="onLoginLogModeChange">
            <el-button :icon="CogIcon" data-admin-search-field="登录日志模式">
              记录模式：
              <span v-if="loginLogMode">{{ loginLogModeLabel }}</span>
              <span
                v-else
                class="inline-block h-3 w-14 animate-pulse rounded-zf-sm bg-border"
                aria-label="加载中"
              ></span>
              <ChevronDownIcon class="ml-1 h-4 w-4" aria-hidden="true" />
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item
                  v-for="option in LOGIN_LOG_MODE_OPTIONS"
                  :key="option.value"
                  :command="option.value"
                >
                  <span class="flex min-w-[148px] items-center justify-between gap-3">
                    {{ option.label }}
                    <CheckIcon
                      v-if="option.value === loginLogMode"
                      class="h-4 w-4 text-zp"
                      aria-hidden="true"
                    />
                  </span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button :icon="TrashIcon" @click="batchDeleteLoginLogByQuery">
            {{ hasFilters ? '删除筛选结果' : '删除全部结果' }}
          </el-button>
        </template>
      </AdminPageHeader>

      <AdminTablePageLayout :show-tools="false">
        <template #search>
          <AdminTableFilterBar
            :values="searchParam"
            :fields="filterFields"
            keyword-prop="username"
            keyword-placeholder="搜索用户名"
            date-prop="searchDate"
            date-segment
            :selected-count="selectedRows.length"
            :loading="loading"
            @apply="applyFilters"
            @clear-selection="tableRef?.clearSelection()"
          >
            <template #filters="{ draft }">
              <el-form-item label="密码">
                <el-input v-model="draft.password" clearable />
              </el-form-item>
              <el-form-item label="登录结果">
                <el-input v-model="draft.result" clearable />
              </el-form-item>
              <el-form-item label="请求 IP">
                <el-input v-model="draft.ip" clearable />
              </el-form-item>
              <el-form-item label="UserAgent">
                <el-input v-model="draft.userAgent" clearable />
              </el-form-item>
              <el-form-item label="Referer" class="zf-admin-filter-bar__span">
                <el-input v-model="draft.referer" clearable />
              </el-form-item>
              <el-form-item label="登录时间" class="zf-admin-filter-bar__span">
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
            <template #selection>
              <el-button type="danger" plain :icon="TrashIcon" @click="batchDeleteLoginLog">
                删除
              </el-button>
            </template>
          </AdminTableFilterBar>
        </template>

        <AdminTableSkeleton
          v-if="initialLoading"
          :row-height="63"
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
          <el-table-column label="用户名" min-width="160">
            <template #default="{ row }">
              <AdminUserCell :name="row.username" />
            </template>
          </el-table-column>
          <el-table-column label="登录结果" min-width="150">
            <template #default="{ row }">
              <span
                class="zf-admin-status"
                :class="
                  isLoginSuccess(row.result)
                    ? 'zf-admin-status--success'
                    : 'zf-admin-status--danger'
                "
                :title="row.result"
              >
                <span class="truncate">{{ row.result || '-' }}</span>
              </span>
            </template>
          </el-table-column>
          <el-table-column label="请求 IP" width="140">
            <template #default="{ row }">
              <span class="font-mono text-xs tabular-nums">{{ row.ip || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="UserAgent" min-width="170">
            <template #default="{ row }">
              <AdminUserAgentCell :value="row.userAgent" />
            </template>
          </el-table-column>
          <el-table-column label="Referer" min-width="150">
            <template #default="{ row }">
              <AdminRefererCell :value="row.referer" />
            </template>
          </el-table-column>
          <el-table-column label="密码" width="130" show-overflow-tooltip>
            <template #default="{ row }">
              <span v-if="row.password" class="font-mono text-xs text-secondary">
                {{ row.password }}
              </span>
              <span v-else class="text-placeholder">—</span>
            </template>
          </el-table-column>
          <el-table-column label="登录时间" width="168">
            <template #default="{ row }">
              <AdminTimeCell :value="row.createTime" />
            </template>
          </el-table-column>
          <el-table-column width="64" align="right" fixed="right">
            <template #default="{ row }">
              <div class="zf-admin-row-actions zf-admin-row-actions--hover">
                <el-popconfirm
                  title="确定删除该登录日志？"
                  confirm-button-text="删除"
                  confirm-button-type="danger"
                  cancel-button-text="取消"
                  @confirm="deleteLoginLog(row.id)"
                >
                  <template #reference>
                    <button
                      type="button"
                      class="zf-icon-btn zf-icon-btn--sm zf-icon-btn--danger"
                      aria-label="删除登录日志"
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
              label="没有符合条件的登录日志"
            />
            <ZEmptyState
              v-else
              illustration="log"
              compact
              label="还没有登录记录"
              description="用户登录后会在这里记录登录结果、请求 IP 和设备，便于排查异常登录。是否记录及记录内容由「记录模式」决定。"
            />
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
import { dateValueFormat, defaultTime, shortcuts } from '~/utils'
import { useAdminBatchDeleteFlow } from '~/composables/admin/useAdminBatchDelete'
import { useAdminPagedList } from '~/composables/admin/useAdminPagedList'
import { countActiveFilters } from '~/composables/admin/useAdminTableFilter'

import {
  batchDeleteLoginLogByQueryReq,
  batchDeleteLoginLogReq,
  deleteLoginLogReq,
  getLoginLogConfigReq,
  getLoginLogListReq,
  updateLoginLogConfigReq,
} from '~/api/admin/admin-login-log'
import type { LoginLogMode } from '~/api/admin/admin-login-log'
import type { LoginLogItem } from '~/types/admin/login-log'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import { useTemplateRef } from 'vue'

import AdminTableFilterBar from '~/components/admin/shared/AdminTableFilterBar.vue'
import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import AdminUserCell from '~/components/admin/shared/AdminUserCell.vue'
import AdminUserAgentCell from '~/components/admin/shared/AdminUserAgentCell.vue'
import AdminRefererCell from '~/components/admin/shared/AdminRefererCell.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import useGlobalConfigStore from '~/stores/global-config'
import TrashIcon from '~icons/heroicons/trash'
import CogIcon from '~icons/heroicons/cog-6-tooth'
import ChevronDownIcon from '~icons/heroicons/chevron-down'
import CheckIcon from '~icons/heroicons/check'

const globalConfigStore = useGlobalConfigStore()

const toast = useToast()

const tableSkeletonColumns: AdminTableSkeletonColumn[] = [
  { width: 44, type: 'checkbox' },
  { minWidth: 160, type: 'avatar' },
  { minWidth: 150 },
  { width: 140 },
  { minWidth: 170, type: 'avatar', lines: 2 },
  { minWidth: 150 },
  { width: 130 },
  { width: 168, lines: 2 },
  { width: 64, type: 'actions', align: 'right', label: false, hoverActions: true },
]

const LOGIN_LOG_MODE_OPTIONS: { value: LoginLogMode; label: string }[] = [
  { value: 'off', label: '关闭日志' },
  { value: 'all', label: '全部记录' },
  { value: 'ignoreSuccessPwd', label: '不记录成功密码' },
  { value: 'ignoreAllPwd', label: '不记录密码' },
]

const filterFields: AdminTableFilterField[] = [
  { prop: 'password', label: '密码' },
  { prop: 'result', label: '登录结果' },
  { prop: 'ip', label: '请求 IP' },
  { prop: 'userAgent', label: 'UserAgent' },
  { prop: 'referer', label: 'Referer' },
  { prop: 'searchDate', label: '登录时间' },
]

const searchParam = reactive({
  page: 1,
  limit: 10,
  username: '',
  password: '',
  result: '',
  ip: '',
  userAgent: '',
  referer: '',
  dateFrom: '',
  dateTo: '',
  searchDate: [] as string[],
})

const { loading, initialLoading, pageData, total, loadData } = useAdminPagedList(() =>
  getLoginLogListReq(searchParam)
)

const hasFilters = computed(
  () => countActiveFilters(searchParam, [...filterFields, { prop: 'username', label: '' }]) > 0
)

const applyFilters = (patch: Partial<typeof searchParam>) => {
  Object.assign(searchParam, patch)
  searchParam.page = 1
  loadData()
}

const isLoginSuccess = (result?: string) => !!result && result.includes('成功')

const loginLogMode = ref<LoginLogMode | null>(null)
const loginLogModeLabel = computed(
  () => LOGIN_LOG_MODE_OPTIONS.find((item) => item.value === loginLogMode.value)?.label ?? ''
)

const loadLoginLogMode = () => {
  getLoginLogConfigReq().then((res) => {
    loginLogMode.value = res.data?.loginLogMode ?? 'off'
  })
}

const onLoginLogModeChange = (mode: LoginLogMode) => {
  if (mode === loginLogMode.value) return
  updateLoginLogConfigReq(mode).then(() => {
    loginLogMode.value = mode
    toast.success('登录日志模式已更新')
    loadData()
  })
}

const deleteLoginLog = (id: number) => {
  deleteLoginLogReq(id).then(() => {
    toast.success('删除成功')
    loadData()
  })
}

const tableRef = useTemplateRef('tableRef')
const selectedRows = ref<LoginLogItem[]>([])

const { batchDelete: batchDeleteLoginLog, batchDeleteByQuery: batchDeleteLoginLogByQuery } =
  useAdminBatchDeleteFlow<LoginLogItem>({
    entityName: '登录日志',
    getSelectionRows: (): LoginLogItem[] => tableRef.value?.getSelectionRows() ?? [],
    deleteRows: (rows) => batchDeleteLoginLogReq({ ids: rows.map((item) => item.id) }),
    byQuery: { total, request: () => batchDeleteLoginLogByQueryReq(searchParam) },
    reload: loadData,
  })

onMounted(() => {
  loadData()
  loadLoginLogMode()
})
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 登录日志
</route>
