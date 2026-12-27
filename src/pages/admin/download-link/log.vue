<template>
  <div ref="logPage" class="zf-admin-download-link flex h-full flex-col">
    <AdminSettingLayout>
      <AdminPageHeader title="下载日志">
        <template #action>
          <el-popover :disabled="!siteSetting" placement="bottom-end" :width="260" trigger="click">
            <template #reference>
              <button
                type="button"
                class="flex items-center justify-center gap-1 text-sm font-medium text-secondary transition-colors hover:text-primary"
                :disabled="!siteSetting"
              >
                <i-ic-baseline-settings />
                <span>记录设置</span>
              </button>
            </template>
            <div v-if="siteSetting" class="text-sm">
              <div
                v-for="meta in RECORD_LOG_SWITCHES"
                :key="meta.key"
                class="flex items-center justify-between py-1.5"
              >
                <el-tooltip :content="meta.tip" placement="left">
                  <span class="text-regular">{{ meta.shortLabel }}</span>
                </el-tooltip>
                <el-switch
                  v-model="siteSetting[meta.key]"
                  active-text="是"
                  inactive-text="否"
                  inline-prompt
                  :disabled="recordSaving"
                  @change="saveRecordSwitch(meta.key, $event)"
                />
              </div>
              <div class="mt-1.5 border-t border-border-light pt-1.5 text-right">
                <router-link to="/admin/download-link/setting" class="link text-xs font-medium">
                  前往完整设置 →
                </router-link>
              </div>
            </div>
          </el-popover>
        </template>
      </AdminPageHeader>

      <AdminTablePageLayout :show-tools="false" :show-pagination="showList && total > 0">
        <template #search>
          <AdminTableFilterBar
            :values="searchParam"
            :fields="filterFields"
            keyword-prop="path"
            keyword-placeholder="搜索文件路径"
            date-prop="searchDate"
            date-segment
            inline-reset
            :selected-count="selectedRows.length"
            :loading="loading"
            @keyword-pending="keywordPending = $event"
            @apply="applyFilters"
            @clear-selection="tableRef?.clearSelection()"
          >
            <template #chip-storageKey="{ text, value }">
              <AdminStorageLabel
                :name="text"
                :inactive="typeof value === 'string' && inactiveStorageKeys.has(value)"
              />
            </template>
            <template #filters="{ draft }">
              <el-form-item label="存储源">
                <ZPinyinSelect
                  v-model="draft.storageKey"
                  clearable
                  filterable
                  placeholder="全部存储源"
                >
                  <template #label="{ label, value }">
                    <AdminStorageLabel :name="label" :inactive="inactiveStorageKeys.has(value)" />
                  </template>
                  <el-option
                    v-for="item in storageOptions"
                    :key="item.storageKey"
                    :label="item.storageName || item.storageKey"
                    :value="item.storageKey"
                  >
                    <div class="flex justify-between gap-6">
                      <span class="flex items-center gap-2">
                        <AdminStorageTypeIcon
                          :type="storageTypeByKey.get(item.storageKey)"
                          :inactive="inactiveStorageKeys.has(item.storageKey)"
                        />
                        <AdminStorageLabel
                          :name="item.storageName || item.storageKey"
                          :inactive="inactiveStorageKeys.has(item.storageKey)"
                        />
                      </span>
                      <span class="text-placeholder">{{ item.storageKey }}</span>
                    </div>
                  </el-option>
                </ZPinyinSelect>
              </el-form-item>
              <el-form-item label="下载类型">
                <el-tree-select
                  :model-value="draft.downloadType"
                  :data="DOWNLOAD_TYPE_TREE"
                  :props="{ label: 'label', children: 'children' }"
                  node-key="value"
                  multiple
                  show-checkbox
                  check-on-click-node
                  :expand-on-click-node="false"
                  :render-after-expand="false"
                  clearable
                  collapse-tags
                  collapse-tags-tooltip
                  placeholder="全部类型"
                  @update:model-value="draft.downloadType = stripGroupKeys($event)"
                />
              </el-form-item>
              <el-form-item label="短链 Key">
                <el-input v-model="draft.shortKey" clearable />
              </el-form-item>
              <el-form-item label="请求 IP">
                <el-input v-model="draft.ip" clearable />
              </el-form-item>
              <el-form-item label="UserAgent">
                <el-input v-model="draft.userAgent" clearable />
              </el-form-item>
              <el-form-item label="Referer">
                <el-input v-model="draft.referer" clearable />
              </el-form-item>
              <el-form-item label="下载时间" class="zf-admin-filter-bar__span">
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
                entity-name="下载日志"
                :page-rows="pageData"
                :selected-rows="selectedRows"
                :target="deleteTarget"
                :delete-rows="batchDeleteDownloadLogReq"
                :delete-query="batchDeleteDownloadLogReqByQueryReq"
                :reload="loadData"
              />
            </template>
          </AdminTableFilterBar>
        </template>

        <DefineLogIdentity v-slot="{ row }">
          <AdminFileCell :path="row.path" :folder="(row.fileCount ?? 1) > 1">
            <template v-if="downloadLinkOf(row)" #tools>
              <span class="zf-admin-cell-tools">
                <ZCopyButton
                  class="zf-admin-cell-tool"
                  :text="downloadLinkOf(row)"
                  label="下载链接"
                />
                <el-tooltip content="打开下载链接" placement="top" :show-after="200">
                  <button
                    type="button"
                    class="zf-icon-btn zf-admin-cell-tool"
                    aria-label="打开下载链接"
                    @click="openLink(downloadLinkOf(row))"
                  >
                    <OpenInNewIcon aria-hidden="true" />
                  </button>
                </el-tooltip>
              </span>
            </template>
            <template v-if="(row.fileCount ?? 1) > 1" #sub>
              <span :title="formatFileList(row.fileList)">{{ row.fileCount }} 个文件</span>
            </template>
          </AdminFileCell>
        </DefineLogIdentity>
        <DefineLogStorage v-slot="{ row }">
          <span class="zf-admin-cell-identity">
            <AdminStorageTypeIcon
              :type="row.storageType?.key"
              :inactive="row.storageKey != null && inactiveStorageKeys.has(row.storageKey)"
            />
            <span class="truncate">{{ row.storageName || '-' }}</span>
          </span>
        </DefineLogStorage>
        <DefineLogResult v-slot="{ row }">
          <span class="zf-admin-cell-stack">
            <span class="zf-admin-cell-main zf-admin-cell-main--plain">
              {{ DOWNLOAD_TYPE_META[row.downloadType]?.label || row.downloadType || '未知' }}
            </span>
            <span
              v-if="row.shortKey || row.shareKey"
              class="zf-admin-cell-sub font-mono"
              :title="row.shortKey ? '短链 Key' : '分享 Key'"
            >
              {{ row.shortKey || row.shareKey }}
            </span>
          </span>
        </DefineLogResult>
        <DefineLogActions v-slot="{ row }">
          <div class="zf-admin-row-actions">
            <el-popconfirm
              title="确定删除该下载日志？"
              confirm-button-text="删除"
              confirm-button-type="danger"
              cancel-button-text="取消"
              @confirm="deleteLink(row.id)"
            >
              <template #reference>
                <button
                  type="button"
                  class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
                  aria-label="删除下载日志"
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
          :row-height="compact ? 87 : 67"
          :card="{ identity: 'file', fields: 4, height: 247, trailing: 'badge' }"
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
          <el-table-column :label="compact ? '文件 / 存储源' : '文件'" min-width="170">
            <template #default="{ row }">
              <LogIdentity :row="row" />
              <div v-if="compact" class="mt-1 text-xs text-secondary">
                <LogStorage :row="row" />
              </div>
            </template>
          </el-table-column>
          <el-table-column v-if="!compact" label="存储源" min-width="102">
            <template #default="{ row }"><LogStorage :row="row" /></template>
          </el-table-column>
          <el-table-column label="下载类型" width="90">
            <template #default="{ row }"><LogResult :row="row" /></template>
          </el-table-column>
          <el-table-column :label="compact ? '客户端 / Referer' : '客户端'" min-width="137">
            <template #default="{ row }">
              <AdminUserAgentCell :value="row.userAgent" />
              <div v-if="compact" class="mt-1 text-xs text-secondary">
                <AdminRefererCell :value="row.referer" />
              </div>
            </template>
          </el-table-column>
          <el-table-column v-if="!compact" label="Referer" min-width="104">
            <template #default="{ row }"><AdminRefererCell :value="row.referer" /></template>
          </el-table-column>
          <el-table-column v-if="!compact" label="请求 IP" min-width="120" show-overflow-tooltip>
            <template #default="{ row }"
              ><span class="font-mono text-xs tabular-nums">{{ row.ip || '-' }}</span></template
            >
          </el-table-column>
          <el-table-column :label="compact ? '下载时间 / IP' : '下载时间'" width="172">
            <template #default="{ row }"
              ><AdminTimeCell :value="row.createTime" />
              <div v-if="compact" class="mt-1 break-all font-mono text-xs text-secondary">
                {{ row.ip || '无 IP' }}
              </div>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="88" align="right">
            <template #default="{ row }"><LogActions :row="row" /></template>
          </el-table-column>
          <template #record="{ index, selected, toggle }">
            <AdminLogRecord :row="pageData[index]" :selected="selected" @toggle="toggle">
              <template #identity><LogIdentity :row="pageData[index]" /></template>
              <template #result><LogResult :row="pageData[index]" /></template>
              <template #fields
                ><dt>存储源</dt>
                <dd><LogStorage :row="pageData[index]" /></dd
              ></template>
              <template #actions><LogActions :row="pageData[index]" /></template>
            </AdminLogRecord>
          </template>
          <template #empty>
            <ZEmptyState
              v-if="hasFilters"
              illustration="filter"
              compact
              label="没有符合条件的下载日志"
            />
            <ZEmptyState
              v-else
              illustration="log"
              compact
              label="还没有下载记录"
              description="文件被成功下载或预览后会记录在这里，记录哪些下载方式由「记录设置」决定。"
            >
              <router-link to="/admin/download-link/setting" class="link text-sm font-medium">
                前往记录设置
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
import { useElementSize, createReusableTemplate } from '@vueuse/core'
import AdminLogRecord from '~/components/admin/shared/AdminLogRecord.vue'
import { ElTableColumn as TableColumn } from 'element-plus'
import AdminStorageLabel from '~/components/admin/shared/AdminStorageLabel.vue'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import useStorageList from '~/composables/admin/useStorageList'
import type { LocationQueryValue } from 'vue-router'
import ZPinyinSelect from '~/components/ZPinyinSelect.vue'
import ZEmptyState from '~/components/ZEmptyState.vue'
import AdminLogActions from '~/components/admin/shared/AdminLogActions.vue'
import AdminTableFilterBar from '~/components/admin/shared/AdminTableFilterBar.vue'
import AdminFileCell from '~/components/admin/shared/AdminFileCell.vue'
import AdminTimeCell from '~/components/admin/shared/AdminTimeCell.vue'
import AdminUserAgentCell from '~/components/admin/shared/AdminUserAgentCell.vue'
import AdminRefererCell from '~/components/admin/shared/AdminRefererCell.vue'
import { countActiveFilters, tableDatePicker } from '~/composables/admin/useAdminTableFilter'
import type { AdminTableFilterField } from '~/types/admin/table-filter'
import { useAdminLogList } from '~/composables/admin/useAdminLogList'
import type { DownloadLogItem } from '~/types/admin/download-log'
import { useTemplateRef } from 'vue'

import { loadLinkConfigReq, updateLinkSettingReq } from '~/api/admin/admin-setting'
import { RECORD_LOG_SWITCHES } from '~/composables/admin/recordLogSwitches'
import type { LogConfigKey } from '~/composables/admin/recordLogSwitches'
import { ConfigRefreshError } from '~/api/admin/config-state'
import {
  batchDeleteDownloadLogReq,
  batchDeleteDownloadLogReqByQueryReq,
  deleteDownloadLogReq,
  getDownloadLogListReq,
  getDownloadLogStorageOptionsReq,
} from '~/api/admin/admin-download-log'

import useAdminConfigPage from '~/composables/admin/useAdminConfigPage'

const cardBelow = 710
const toast = useToast()
const { configData: siteSetting, saveData } = useAdminConfigPage(
  loadLinkConfigReq,
  updateLinkSettingReq,
  undefined,
  {
    cacheKey: 'admin-config-link',
    successMessage: false,
  }
)
const recordSaving = ref(false)
const saveRecordSwitch = async (key: LogConfigKey, enabled: string | number | boolean) => {
  recordSaving.value = true
  try {
    await saveData({ [key]: enabled })
    toast.success('保存成功')
  } catch (error) {
    if (!(error instanceof ConfigRefreshError) && siteSetting.value)
      siteSetting.value[key] = !enabled
  } finally {
    recordSaving.value = false
  }
}

import useGlobalConfigStore from '~/stores/global-config'
import TrashIcon from '~icons/heroicons/trash'
import ZCopyButton from '~/components/ZCopyButton.vue'
import OpenInNewIcon from '~icons/material-symbols/open-in-new'
import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
let globalConfigStore = useGlobalConfigStore()

const tableSkeletonColumns = computed<AdminTableSkeletonColumn[]>(() => [
  { width: 40, type: 'checkbox' },
  { minWidth: 170, type: 'file', lines: compact.value ? 3 : 2 },
  ...(compact.value ? [] : [{ minWidth: 102 }]),
  { width: 90, lines: 2 },
  { minWidth: 137, type: 'avatar', lines: compact.value ? 3 : 2 },
  ...(compact.value ? [] : [{ minWidth: 104 }, { minWidth: 120 }]),
  { width: 172, lines: compact.value ? 3 : 2 },
  { width: 88, type: 'buttons', align: 'right' },
])

interface DownloadTypeMeta {
  value: string
  label: string
  group: string
}

const DOWNLOAD_TYPES: DownloadTypeMeta[] = [
  { value: 'directLink', label: '直链', group: '直链' },
  { value: 'shortLink', label: '短链', group: '短链' },
  { value: 'file', label: '普通下载', group: '直接下载' },
  { value: 'fileBatch', label: '批量下载', group: '直接下载' },
  { value: 'filePackage', label: '打包下载', group: '直接下载' },
  { value: 'share', label: '分享下载', group: '直接下载' },
  { value: 'shareBatch', label: '分享批量', group: '直接下载' },
  { value: 'sharePackage', label: '分享打包', group: '直接下载' },
  { value: 'proxyDownload', label: '代理下载', group: '直接下载' },
  { value: 'preview', label: '预览', group: '预览' },
]
const DOWNLOAD_TYPE_META = Object.fromEntries(DOWNLOAD_TYPES.map((t) => [t.value, t]))
const DOWNLOAD_TYPE_GROUPS = ['直链', '短链', '直接下载', '预览'].map((g) => ({
  label: g,
  options: DOWNLOAD_TYPES.filter((t) => t.group === g),
}))

const DOWNLOAD_TYPE_GROUP_PREFIX = 'group:'
const DOWNLOAD_TYPE_TREE = DOWNLOAD_TYPE_GROUPS.map((g) =>
  g.options.length === 1
    ? { value: g.options[0].value, label: g.options[0].label }
    : {
        value: `${DOWNLOAD_TYPE_GROUP_PREFIX}${g.label}`,
        label: g.label,
        children: g.options.map((o) => ({ value: o.value, label: o.label })),
      }
)

const formatFileList = (raw: string | null | undefined) => {
  if (!raw) return '-'
  try {
    const arr = JSON.parse(raw)
    return Array.isArray(arr) && arr.length ? arr.join('，') : String(raw)
  } catch {
    return String(raw)
  }
}

const searchParam = ref<{
  shortKey: string
  downloadType: string[]
  storageKey: string | undefined
  page: number
  limit: number
  path: string
  ip: string
  userAgent: string
  referer: string
  searchDate: string[]
}>({
  shortKey: '',
  downloadType: [],
  storageKey: undefined,
  page: 1,
  limit: 10,
  path: '',
  ip: '',
  userAgent: '',
  referer: '',
  searchDate: [],
})

// 勾选父节点时 tree-select 会带出合成的分组 key，提交前过滤掉，downloadType 始终只含叶子类型值
const stripGroupKeys = (val: string[] | null | undefined) =>
  (val || []).filter((v) => !String(v).startsWith(DOWNLOAD_TYPE_GROUP_PREFIX))

// 存储源筛选选项来自下载日志中出现过的存储源（含已删除）
const { storageTypeByKey, inactiveStorageKeys } = useStorageList()
const storageOptions = ref<{ storageKey: string; storageName?: string }[]>([])
const loadStorageOptions = () => {
  getDownloadLogStorageOptionsReq().then((res) => {
    storageOptions.value = res.data || []
  })
}
loadStorageOptions()

const filterFields: AdminTableFilterField[] = [
  {
    prop: 'storageKey',
    label: '存储源',
    empty: null,
    format: (value) => {
      const item = storageOptions.value.find((option) => option.storageKey === value)
      return item?.storageName || String(value)
    },
  },
  {
    prop: 'downloadType',
    label: '下载类型',
    empty: [],
    format: (value) =>
      (Array.isArray(value) ? value : [])
        .map((type) => DOWNLOAD_TYPE_META[type]?.label || type)
        .join('、'),
  },
  { prop: 'shortKey', label: '短链 Key' },
  { prop: 'ip', label: '请求 IP' },
  { prop: 'userAgent', label: 'UserAgent' },
  { prop: 'referer', label: 'Referer' },
  { prop: 'searchDate', label: '下载时间' },
]

const route = useRoute()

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
  getDownloadLogListReq,
  searchParam.value,
  () => searchParam.value,
  () => hasFilters.value
)

const applyQueryFilters = () => {
  const pickStr = (val: LocationQueryValue | LocationQueryValue[] | undefined) =>
    (Array.isArray(val) ? val[0] : val) || ''
  const fields = ['path', 'ip', 'referer', 'storageKey'] as const
  fields.forEach((field) => {
    const value = pickStr(route.query[field])
    if (value) {
      searchParam.value[field] = value
    }
  })
}

const hasFilters = computed(
  () => countActiveFilters(searchParam.value, [...filterFields, { prop: 'path', label: '' }]) > 0
)

const applyFilters = (patch: Partial<typeof searchParam.value>) => {
  Object.assign(searchParam.value, patch)
  searchParam.value.page = 1
  loadData()
}

const downloadLinkOf = (row: DownloadLogItem) => (row.shortKey ? row.shortLink : row.pathLink) || ''

onMounted(() => {
  applyQueryFilters()
  loadData()
})

const deleteLink = (id: string | number) => {
  deleteDownloadLogReq(id).then(() => {
    toast.success('删除成功')
    loadData()
  })
}

const { width: logWidth } = useElementSize(useTemplateRef('logPage'))
const compact = computed(() => logWidth.value < 1040)
const [DefineLogIdentity, LogIdentity] = createReusableTemplate<{ row: DownloadLogItem }>()
const [DefineLogStorage, LogStorage] = createReusableTemplate<{ row: DownloadLogItem }>()
const [DefineLogResult, LogResult] = createReusableTemplate<{ row: DownloadLogItem }>()
const [DefineLogActions, LogActions] = createReusableTemplate<{ row: DownloadLogItem }>()
const tableRef = useTemplateRef('tableRef')
const selectedRows = ref<DownloadLogItem[]>([])

let openLink = (url: string) => {
  window.open(url)
}

const ElTableColumn = TableColumn<DownloadLogItem>
</script>

<route lang="yaml">
meta:
  layout: admin
  name: 下载日志
</route>
