<template>
  <div ref="logPage" class="zf-admin-login-log flex h-full flex-col">
    <AdminSettingLayout>
      <DefineModeDropdown v-slot="{ inHeader }">
        <el-dropdown
          trigger="click"
          :disabled="!loginLogMode || savingMode"
          @command="onLoginLogModeChange"
        >
          <button
            v-if="inHeader"
            type="button"
            class="inline-flex min-h-7 items-center gap-1 rounded-zf-sm text-xs font-medium text-secondary hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp disabled:cursor-wait"
            :disabled="!loginLogMode || savingMode"
            :title="'切换登录日志记录模式，当前为' + loginLogModeLabel"
            :aria-label="'切换登录日志记录模式，当前为' + loginLogModeLabel"
          >
            密码
            <span v-if="!compact" class="ml-1 border-l border-border pl-2 font-normal">{{
              loginLogModeLabel
            }}</span>
            <ChevronDownIcon class="size-3.5" aria-hidden="true" />
          </button>
          <el-button
            v-else
            :disabled="!loginLogMode || savingMode"
            :icon="CogIcon"
            data-admin-search-field="登录日志模式"
          >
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
      </DefineModeDropdown>
      <AdminPageHeader title="登录日志">
        <template #action>
          <ModeDropdown :in-header="false" />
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

        <DefineLogIdentity v-slot="{ row }">
          <AdminUserCell :name="row.username" />
        </DefineLogIdentity>
        <DefineLogResult v-slot="{ row }">
          <span
            class="zf-admin-status"
            :class="
              isLoginSuccess(row.result) ? 'zf-admin-status--success' : 'zf-admin-status--danger'
            "
            :title="row.result"
          >
            <span class="truncate">{{ row.result || '-' }}</span>
          </span>
        </DefineLogResult>
        <DefineLogActions v-slot="{ row }">
          <div class="zf-admin-row-actions">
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
        </DefineLogActions>
        <AdminTableSkeleton
          v-if="initialLoading"
          :columns="tableSkeletonColumns"
          :card-below="cardBelow"
          :header-height="53"
          :row-height="compact ? 83 : 63"
          :card="{ identity: 'avatar', fields: 3, height: 195, trailing: 'badge' }"
        />

        <ElTablePlus
          v-else
          ref="tableRef"
          v-loading="loading"
          :card-below="cardBelow"
          :data="pageData"
          :size="globalConfigStore.adminTable.size"
          @selection-change="selectedRows = $event"
        >
          <el-table-column type="selection" width="40" />
          <el-table-column :label="compact ? '用户名 / 结果' : '用户名'" min-width="108">
            <template #default="{ row }">
              <LogIdentity :row="row" />
              <div v-if="compact" class="mt-1 text-xs"><LogResult :row="row" /></div>
            </template>
          </el-table-column>
          <el-table-column v-if="!compact" label="登录结果" min-width="100">
            <template #default="{ row }"><LogResult :row="row" /></template>
          </el-table-column>
          <el-table-column :label="compact ? '客户端 / Referer' : '客户端'" width="138">
            <template #default="{ row }">
              <AdminUserAgentCell :value="row.userAgent" />
              <div v-if="compact" class="mt-1 text-xs text-secondary">
                <AdminRefererCell :value="row.referer" />
              </div>
            </template>
          </el-table-column>
          <el-table-column v-if="!compact" label="Referer" min-width="96">
            <template #default="{ row }"><AdminRefererCell :value="row.referer" /></template>
          </el-table-column>
          <el-table-column label="请求 IP" :width="compact ? 108 : 124" show-overflow-tooltip>
            <template #default="{ row }"
              ><span class="font-mono text-xs tabular-nums">{{ row.ip || '-' }}</span></template
            >
          </el-table-column>
          <el-table-column label="密码" :width="modeColumnWidth" show-overflow-tooltip>
            <template #header><ModeDropdown :in-header="true" /></template>
            <template #default="{ row }">
              <span v-if="row.password" class="font-mono text-xs text-secondary">
                {{ row.password }}
              </span>
              <span v-else class="text-placeholder">—</span>
            </template>
          </el-table-column>
          <el-table-column label="登录时间" width="172">
            <template #default="{ row }"><AdminTimeCell :value="row.createTime" /> </template>
          </el-table-column>
          <el-table-column label="操作" width="52" align="right">
            <template #default="{ row }"><LogActions :row="row" /></template>
          </el-table-column>
          <template #record="{ index, selected, toggle }">
            <AdminLogRecord :row="pageData[index]" :selected="selected" @toggle="toggle">
              <template #identity><LogIdentity :row="pageData[index]" /></template>
              <template #result><LogResult :row="pageData[index]" /></template>
              <template v-if="pageData[index].password" #fields>
                <dt>密码</dt>
                <dd class="break-all font-mono">{{ pageData[index].password }}</dd>
              </template>
              <template #actions><LogActions :row="pageData[index]" /></template>
            </AdminLogRecord>
          </template>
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
import { ElTableColumn as TableColumn } from 'element-plus'
import { useElementSize, createReusableTemplate } from '@vueuse/core'
import AdminLogRecord from '~/components/admin/shared/AdminLogRecord.vue'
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

const cardBelow = 710
const globalConfigStore = useGlobalConfigStore()

const toast = useToast()

const tableSkeletonColumns = computed<AdminTableSkeletonColumn[]>(() => [
  { width: 40, type: 'checkbox' },
  { minWidth: 108, type: 'avatar', lines: compact.value ? 2 : 1 },
  ...(compact.value ? [] : [{ minWidth: 100 }]),
  { width: 138, type: 'avatar', lines: compact.value ? 3 : 2 },
  ...(compact.value ? [] : [{ minWidth: 96 }]),
  { width: compact.value ? 108 : 124 },
  { width: modeColumnWidth.value },
  { width: 172, lines: 2 },
  { width: 52, type: 'actions', align: 'right' },
])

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

const savingMode = ref(false)
const onLoginLogModeChange = async (mode: LoginLogMode) => {
  if (savingMode.value || mode === loginLogMode.value) return
  savingMode.value = true
  try {
    await updateLoginLogConfigReq(mode)
    loginLogMode.value = mode
    toast.success('登录日志模式已更新')
    loadData()
  } finally {
    savingMode.value = false
  }
}

const deleteLoginLog = (id: number) => {
  deleteLoginLogReq(id).then(() => {
    toast.success('删除成功')
    loadData()
  })
}

const ElTableColumn = TableColumn<LoginLogItem>
const { width: logWidth } = useElementSize(useTemplateRef('logPage'))
const compact = computed(() => logWidth.value < 1000)
const modeColumnWidth = computed(() => {
  if (compact.value) return logWidth.value < 766 ? 90 : 136
  return Math.min(208, Math.floor(logWidth.value * 0.16))
})
const [DefineModeDropdown, ModeDropdown] = createReusableTemplate<{ inHeader: boolean }>()
const [DefineLogIdentity, LogIdentity] = createReusableTemplate<{ row: LoginLogItem }>()
const [DefineLogResult, LogResult] = createReusableTemplate<{ row: LoginLogItem }>()
const [DefineLogActions, LogActions] = createReusableTemplate<{ row: LoginLogItem }>()
const tableRef = useTemplateRef('tableRef')
const selectedRows = ref<LoginLogItem[]>([])

const { batchDelete: batchDeleteLoginLog, batchDeleteByQuery: batchDeleteLoginLogByQuery } =
  useAdminBatchDeleteFlow<LoginLogItem>({
    entityName: '登录日志',
    getSelectionRows: (): LoginLogItem[] => selectedRows.value,
    deleteRows: (rows) => batchDeleteLoginLogReq({ ids: rows.map((item) => item.id) }),
    byQuery: { total, request: () => batchDeleteLoginLogByQueryReq(searchParam) },
    reload: loadData,
  })

onMounted(() => {
  loadData()
  loadLoginLogMode()
})
</script>

<style scoped>
.zf-admin-login-log :deep(.el-table .cell) {
  @apply px-2;
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 登录日志
</route>
