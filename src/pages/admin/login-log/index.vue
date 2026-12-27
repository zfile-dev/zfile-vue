<template>
  <div ref="logPage" class="zf-admin-login-log flex h-full flex-col">
    <AdminSettingLayout>
      <div class="space-y-4">
        <AdminPageHeader title="登录日志" />
        <section
          class="zf-admin-login-log__mode"
          data-admin-search-field="登录日志模式"
          data-admin-search-keywords="记录模式 记录密码"
          aria-label="记录模式"
        >
          <span
            class="zf-icon-tile zf-icon-tile--base zf-icon-tile--primary row-span-2 max-sm:hidden"
            aria-hidden="true"
          >
            <ShieldCheckIcon class="h-5 w-5" />
          </span>
          <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm font-semibold">
            <span class="text-primary">记录模式</span>
            <span
              v-if="currentMode"
              class="border-l border-zp/20 pl-2.5 text-zp"
              aria-live="polite"
            >
              {{ currentMode.label }}
            </span>
            <span
              v-else-if="loadingMode"
              class="h-3 w-20 animate-pulse rounded-zf-sm bg-border"
              aria-label="加载中"
            ></span>
          </div>
          <el-button
            v-if="!loadingMode && !currentMode"
            class="sm:row-span-2"
            @click="loadLoginLogMode"
          >
            重试
          </el-button>
          <el-dropdown
            v-else
            class="sm:row-span-2"
            trigger="click"
            placement="bottom-end"
            :disabled="!currentMode || savingMode"
            @command="onLoginLogModeChange"
          >
            <el-button
              type="primary"
              plain
              :disabled="!currentMode || savingMode"
              :loading="savingMode"
              :icon="PencilSquareIcon"
            >
              修改模式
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
          <div class="break-words text-xs leading-5 text-regular max-sm:col-span-2">
            <p v-if="currentMode">{{ currentMode.description }}修改仅影响后续登录。</p>
            <div
              v-else-if="loadingMode"
              class="my-1 h-3 w-3/4 animate-pulse rounded-zf-sm bg-border"
            ></div>
            <p v-if="modeError" role="alert" class="text-danger">{{ modeError }}</p>
          </div>
        </section>
      </div>

      <AdminTablePageLayout :show-tools="false" :show-pagination="showList && total > 0">
        <template #search>
          <AdminTableFilterBar
            :values="searchParam"
            :fields="filterFields"
            keyword-prop="username"
            keyword-placeholder="搜索用户名"
            date-prop="searchDate"
            date-segment
            inline-reset
            :selected-count="selectedRows.length"
            :loading="loading"
            @keyword-pending="keywordPending = $event"
            @apply="applyFilters"
            @clear-selection="tableRef?.clearSelection()"
          >
            <template #filters="{ draft }">
              <el-form-item label="密码">
                <el-input v-model="draft.password" clearable />
              </el-form-item>
              <el-form-item label="登录结果">
                <el-input
                  v-model="draft.result"
                  placeholder="输入登录结果或失败原因关键词"
                  clearable
                />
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
                  type="daterange"
                  v-bind="tableDatePicker"
                  range-separator="至"
                  start-placeholder="开始时间"
                  end-placeholder="结束时间"
                />
              </el-form-item>
            </template>
            <template #selection>
              <AdminLogActions
                allow-unfiltered
                entity-name="登录日志"
                :page-rows="pageData"
                :selected-rows="selectedRows"
                :target="deleteTarget"
                :delete-rows="batchDeleteLoginLogReq"
                :delete-query="batchDeleteLoginLogByQueryReq"
                :reload="loadData"
              />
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
                  class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
                  aria-label="删除登录日志"
                >
                  <TrashIcon aria-hidden="true" />删除
                </button>
              </template>
            </el-popconfirm>
          </div>
        </DefineLogActions>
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
          :header-height="53"
          :row-height="compact ? 83 : 63"
          :card="{ identity: 'avatar', fields: 3, height: 195, trailing: 'badge' }"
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
          <el-table-column label="操作" width="88" align="right">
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
import ListLoadError from '~/components/common/ListLoadError.vue'
import { ElTableColumn as TableColumn } from 'element-plus'
import { useElementSize, createReusableTemplate } from '@vueuse/core'
import AdminLogRecord from '~/components/admin/shared/AdminLogRecord.vue'
import { useAdminLogList } from '~/composables/admin/useAdminLogList'
import { countActiveFilters, tableDatePicker } from '~/composables/admin/useAdminTableFilter'

import {
  batchDeleteLoginLogByQueryReq,
  batchDeleteLoginLogReq,
  deleteLoginLogReq,
  getLoginLogConfigReq,
  getLoginLogListReq,
  updateLoginLogConfigReq,
} from '~/api/admin/admin-login-log'
import type { LoginLogMode } from '~/api/admin/admin-login-log'
import { getErrorMessage } from '~/utils/http-error'
import type { LoginLogItem } from '~/types/admin/login-log'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import { useTemplateRef } from 'vue'

import AdminLogActions from '~/components/admin/shared/AdminLogActions.vue'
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
import PencilSquareIcon from '~icons/heroicons/pencil-square'
import ShieldCheckIcon from '~icons/heroicons/shield-check'
import CheckIcon from '~icons/heroicons/check'

const cardBelow = 752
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
  { width: 88, type: 'buttons', align: 'right' },
])

const LOGIN_LOG_MODE_OPTIONS: { value: LoginLogMode; label: string; description: string }[] = [
  { value: 'off', label: '关闭日志', description: '已停止记录新的登录日志，历史日志仍可查看。' },
  {
    value: 'all',
    label: '全部记录',
    description: '记录登录结果、请求 IP 和设备，可能保存密码原文。',
  },
  {
    value: 'ignoreSuccessPwd',
    label: '不记录成功密码',
    description: '记录登录结果，仅在账号或密码错误时可能保存密码原文。',
  },
  {
    value: 'ignoreAllPwd',
    label: '不记录密码',
    description: '记录登录结果、请求 IP 和设备，不保存密码原文。',
  },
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
  searchDate: [] as string[],
})

const {
  loading,
  initialLoading,
  pageData,
  total,
  showList,
  loadError,
  reload: loadData,
  keywordPending,
  deleteTarget,
} = useAdminLogList(
  getLoginLogListReq,
  searchParam,
  () => searchParam,
  () => hasFilters.value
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
const currentMode = computed(() =>
  LOGIN_LOG_MODE_OPTIONS.find((item) => item.value === loginLogMode.value)
)

const modeError = ref('')
const loadingMode = ref(true)
const loadLoginLogMode = async () => {
  loadingMode.value = true
  modeError.value = ''
  try {
    const res = await getLoginLogConfigReq()
    loginLogMode.value = res.data?.loginLogMode ?? null
    if (!currentMode.value) modeError.value = '无法识别记录模式，请重试。'
  } catch (error) {
    modeError.value = getErrorMessage(error, '无法加载记录模式，请重试。')
  } finally {
    loadingMode.value = false
  }
}

const savingMode = ref(false)
const onLoginLogModeChange = async (mode: LoginLogMode) => {
  if (savingMode.value || mode === loginLogMode.value) return
  savingMode.value = true
  modeError.value = ''
  try {
    await updateLoginLogConfigReq(mode)
    loginLogMode.value = mode
    toast.success('登录日志模式已更新')
    loadData()
  } catch (error) {
    modeError.value = getErrorMessage(error, '记录模式修改失败，请重试。')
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
const compact = computed(() => logWidth.value < 1060)
const modeColumnWidth = computed(() => {
  if (compact.value) return logWidth.value < 800 ? 90 : 136
  return Math.min(208, Math.floor(logWidth.value * 0.16))
})
const [DefineLogIdentity, LogIdentity] = createReusableTemplate<{ row: LoginLogItem }>()
const [DefineLogResult, LogResult] = createReusableTemplate<{ row: LoginLogItem }>()
const [DefineLogActions, LogActions] = createReusableTemplate<{ row: LoginLogItem }>()
const tableRef = useTemplateRef('tableRef')
const selectedRows = ref<LoginLogItem[]>([])

onMounted(() => {
  loadData()
  loadLoginLogMode()
})
</script>

<style scoped>
.zf-admin-login-log__mode {
  @apply grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-zf-lg border border-zp/20 bg-zp/5 p-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-4;
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: 登录日志
</route>
