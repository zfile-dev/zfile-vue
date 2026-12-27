<template>
  <div class="proxy-pool-panel flex min-h-full flex-col">
    <AdminPageHeader v-if="!embedded" title="代理池管理" />

    <div class="mb-4 mt-4 flex flex-wrap items-center justify-between gap-3">
      <div class="zf-btn-row flex flex-wrap gap-2">
        <el-button type="primary" :size="toolbarControlSize" :icon="PlusIcon" @click="openCreate">
          新增代理
        </el-button>
        <el-button
          :size="toolbarControlSize"
          :icon="ArrowPathIcon"
          :disabled="!testConfigReady || !showList || !!loadError"
          :loading="checkingAll"
          @click="checkAll"
        >
          全部检测
        </el-button>
      </div>
      <div class="shrink-0">
        <ProxyTestTargetControl
          v-if="testConfigReady"
          v-model="testTargetUrl"
          v-model:connect-timeout-second="testConnectTimeoutSecond"
          v-model:read-timeout-second="testReadTimeoutSecond"
          :loading="savingTestTarget"
          :dirty="testTargetDirty"
          @save="saveTestTarget"
        />
      </div>
    </div>
    <AdminNoticeBanner
      v-if="testConfigError"
      class="mb-4"
      title="代理测试设置加载失败"
      role="alert"
    >
      {{ testConfigError }} 暂时无法检测代理连通性。
      <template #actions>
        <el-button size="small" :loading="testConfigLoading" @click="loadTestConfig"
          >重试</el-button
        >
      </template>
    </AdminNoticeBanner>
    <div class="toolbar" :class="embedded ? 'mb-4' : 'mb-3'">
      <div class="toolbar__segment">
        <ZFilterSegment v-model="typeFilter" :options="typeFilterOptions" aria-label="协议筛选" />
      </div>
      <div class="toolbar__search">
        <el-input
          v-model="searchKey"
          placeholder="搜索代理…"
          :prefix-icon="MagnifyingGlassIcon"
          :size="toolbarControlSize"
          clearable
        />
      </div>
    </div>

    <AdminTablePageLayout :show-search="false" :show-tools="false" :show-pagination="false">
      <ListLoadError
        v-if="loadError"
        :message="loadError"
        :has-data="showList"
        :retrying="loading"
        @retry="reloadProxies"
      />
      <AdminTableSkeleton
        v-if="initialLoading"
        :columns="tableSkeletonColumns"
        :card-below="cardBelow"
        :row-height="56"
      />

      <ElTablePlus
        v-if="showList"
        v-loading="loading"
        :card-below="cardBelow"
        :size="tableSize"
        :data="tableData"
        row-key="id"
      >
        <template #empty>
          <ZEmptyState
            :illustration="proxyList.length ? 'filter' : 'network-proxy'"
            :label="proxyList.length === 0 ? '暂无网络代理' : '暂无匹配的代理'"
            :description="
              proxyList.length === 0 ? '点击「新增代理」开始配置。' : '试试其他关键词或协议筛选。'
            "
          />
        </template>
        <ElTableColumnPlus prop="name" label="名称" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <div class="flex min-w-0 items-center gap-2">
              <GlobeAltIcon class="h-4 w-4 shrink-0 text-zp" />
              <span class="truncate font-medium text-primary">{{ row.name }}</span>
            </div>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus prop="type" label="协议" width="90" align="center">
          <template #default="{ row }">
            <ZStatusBadge type="neutral" size="md">{{ row.type }}</ZStatusBadge>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="地址" min-width="180">
          <template #default="{ row }">
            <span class="text-secondary">{{ row.host }}:{{ row.port }}</span>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="认证" width="90" align="center">
          <template #default="{ row }">
            <ZStatusBadge v-if="row.username" type="info" size="md">需认证</ZStatusBadge>
            <span v-else class="text-placeholder">—</span>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="状态 · 延迟" width="150" align="center">
          <template #default="{ row }">
            <span v-if="!testConfigReady" class="text-secondary">未检测</span>
            <el-popover
              v-else
              placement="top"
              :width="240"
              :trigger="statusPopoverTrigger"
              :popper-style="{ maxWidth: 'calc(100vw - 32px)' }"
              :popper-options="{
                modifiers: [
                  {
                    name: 'preventOverflow',
                    options: { padding: 16, tether: false, altAxis: true },
                  },
                  { name: 'flip', options: { padding: 16 } },
                ],
              }"
              popper-class="overflow-hidden [--el-popover-border-radius:var(--zf-radius-lg)] [--el-popover-padding:0px]"
            >
              <template #reference>
                <ZStatusBadge
                  :type="healthBadgeType(row.id)"
                  :dot="healthState(row.id) !== 'checking'"
                  clickable
                  :aria-label="`${healthLabel(row.id)}，点击重新检测`"
                  @click.stop="checkOne(row)"
                >
                  <template v-if="healthState(row.id) === 'checking'" #icon>
                    <i-line-md-loading-twotone-loop class="h-3 w-3" aria-hidden="true" />
                  </template>
                  {{ healthLabel(row.id) }}
                </ZStatusBadge>
              </template>
              <div :class="['health-popover-header', healthPopoverVariant(row.id)]">
                <span>{{ healthHeaderTitle(row.id) }}</span>
              </div>
              <div class="health-popover-body">
                <div v-if="healthState(row.id) === 'checking'" class="text-secondary">
                  正在检测代理连通性…
                </div>
                <template v-else-if="checkResults[row.id]">
                  <div class="zf-kv-row">
                    <span class="zf-kv-row__label">延迟</span>
                    <span class="zf-kv-row__value">{{ checkResults[row.id].costMs }} ms</span>
                  </div>
                  <div v-if="checkResults[row.id].httpStatus != null" class="zf-kv-row">
                    <span class="zf-kv-row__label">状态码</span>
                    <span class="zf-kv-row__value">{{ checkResults[row.id].httpStatus }}</span>
                  </div>
                  <div v-if="checkResults[row.id].targetUrl" class="zf-kv-row items-start">
                    <span class="zf-kv-row__label shrink-0">目标地址</span>
                    <span
                      class="zf-kv-row__value break-all text-right"
                      :title="checkResults[row.id].targetUrl"
                    >
                      {{ checkResults[row.id].targetUrl }}
                    </span>
                  </div>
                  <div v-if="!checkResults[row.id].success" class="zf-inline-error">
                    {{ checkResults[row.id].message }}
                  </div>
                </template>
                <div v-else class="text-secondary">点击徽章可立即检测连通性与延迟。</div>
              </div>
            </el-popover>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="关联存储源" width="110" align="center">
          <template #default="{ row }">
            <el-popover
              v-if="row.storageList.length > 0"
              placement="top"
              :trigger="statusPopoverTrigger"
              :popper-style="{ maxWidth: 'calc(100vw - 32px)' }"
              :popper-options="{
                modifiers: [
                  {
                    name: 'preventOverflow',
                    options: { padding: 16, tether: false, altAxis: true },
                  },
                  { name: 'flip', options: { padding: 16 } },
                ],
              }"
              :width="300"
              :show-after="50"
              :hide-after="200"
              popper-class="overflow-hidden [--el-popover-border-radius:var(--zf-radius-lg)] [--el-popover-padding:0px]"
            >
              <template #reference>
                <button type="button" class="inline-flex cursor-pointer select-none items-center">
                  <ZStatusBadge type="primary" size="md">
                    {{ row.storageList.length }}
                    个
                  </ZStatusBadge>
                </button>
              </template>

              <div
                class="flex items-center justify-between border-b border-border/70 bg-zf-tile px-3.5 py-2.5"
              >
                <div class="flex items-center gap-1.5 text-xs font-semibold text-primary">
                  <FolderIcon class="h-4 w-4 text-zp" />
                  <span>关联存储源（{{ row.storageList.length }}）</span>
                </div>
              </div>

              <div class="max-h-64 space-y-1 overflow-y-auto p-1.5">
                <router-link
                  v-for="storage in row.storageList"
                  :key="storage.id"
                  :to="{
                    path: `/admin/storage-edit/${storage.id}`,
                    query: { field: 'proxyId' },
                  }"
                  class="group flex items-center justify-between gap-2.5 rounded-zf-md border border-transparent p-2 transition-colors hover:border-border/60 hover:bg-zf-hover"
                >
                  <AdminStorageTypeIcon :type="storage.type" :inactive="storage.enable === false" />
                  <div class="flex min-w-0 flex-1 flex-col">
                    <div class="flex items-center gap-1.5">
                      <span
                        class="truncate text-xs font-medium text-primary transition-colors group-hover:text-zp"
                        :title="storage.name"
                      >
                        {{ storage.name }}
                      </span>
                      <span
                        v-if="storage.typeDescription"
                        class="shrink-0 rounded-zf-sm bg-zf-tile px-1.5 py-0.5 text-3xs font-normal text-secondary"
                      >
                        {{ storage.typeDescription }}
                      </span>
                    </div>
                    <span v-if="storage.key" class="truncate font-mono text-xs text-placeholder">
                      /{{ storage.key }}
                    </span>
                  </div>

                  <span
                    class="flex h-6 w-6 shrink-0 items-center justify-center rounded-zf-sm border border-border/50 bg-surface text-secondary shadow-sm transition-colors group-hover:border-zp group-hover:bg-zp/10 group-hover:text-zp"
                    title="前往编辑存储源"
                    aria-hidden="true"
                  >
                    <PencilIcon class="h-3 w-3" />
                  </span>
                </router-link>
              </div>
            </el-popover>
            <span v-else class="text-xs text-placeholder">0</span>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus prop="remark" label="备注" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            <span :class="row.remark ? 'text-regular' : 'text-placeholder'">
              {{ row.remark || '暂无描述信息' }}
            </span>
          </template>
        </ElTableColumnPlus>

        <ElTableColumnPlus label="操作" width="204" align="right" fixed="right">
          <template #default="{ row }">
            <div class="zf-admin-row-actions flex-wrap gap-1 max-sm:-ml-2">
              <button
                type="button"
                class="zf-btn-action zf-admin-row-action zf-admin-row-action--primary"
                aria-label="编辑代理"
                @click="openEdit(row)"
              >
                <PencilSquareIcon aria-hidden="true" />编辑
              </button>
              <button
                type="button"
                class="zf-btn-action zf-admin-row-action"
                aria-label="立即检测"
                :disabled="!testConfigReady"
                @click="checkOne(row)"
              >
                <BeakerIcon aria-hidden="true" />检测
              </button>
              <el-popconfirm
                title="确定删除该代理？"
                confirm-button-text="删除"
                confirm-button-type="danger"
                cancel-button-text="取消"
                @confirm="deleteProxy(row)"
              >
                <template #reference>
                  <button
                    type="button"
                    class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
                    aria-label="删除代理"
                  >
                    <TrashIcon aria-hidden="true" />删除
                  </button>
                </template>
              </el-popconfirm>
            </div>
          </template>
        </ElTableColumnPlus>
      </ElTablePlus>
    </AdminTablePageLayout>

    <NetworkProxyEditDialog
      v-model:visible="editVisible"
      :proxy="editProxy"
      :test-target-url="normalizedTestTargetUrl"
      :test-connect-timeout-second="testConnectTimeoutSecond"
      :test-read-timeout-second="testReadTimeoutSecond"
      :test-disabled="!testConfigReady"
      @saved="reloadProxies"
    />
  </div>
</template>

<script setup lang="ts">
import ListLoadError from '~/components/common/ListLoadError.vue'
import AdminNoticeBanner from '~/components/admin/shared/AdminNoticeBanner.vue'
import { useAdminPagedList } from '~/composables/admin/useAdminPagedList'
import { getErrorMessage } from '~/utils/http-error'
import AdminStorageTypeIcon from '~/components/admin/shared/AdminStorageTypeIcon.vue'
import {
  loadProxyListReq,
  deleteProxyReq,
  checkProxyReq,
  loadProxyTestConfigReq,
  saveProxyTestConfigReq,
} from '~/api/admin/admin-proxy'
import NetworkProxyEditDialog from '~/components/admin/proxy/NetworkProxyEditDialog.vue'
import ProxyTestTargetControl from '~/components/admin/proxy/ProxyTestTargetControl.vue'
import AdminTablePageLayout from '~/components/admin/shared/AdminTablePageLayout.vue'
import AdminTableSkeleton from '~/components/admin/shared/AdminTableSkeleton.vue'
import type { AdminTableSkeletonColumn } from '~/types/admin/table-skeleton'
import {
  DEFAULT_PROXY_TEST_TARGET_URL,
  DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND,
  DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND,
  type NetworkProxyTestConfig,
  type NetworkProxyItem,
  type ProxyCheckResult,
} from '~/types/admin/network-proxy'
import { createPinyinMatcher } from '~/composables/usePinyinSelectFilter'
import useGlobalConfigStore from '~/stores/global-config'
import { isMobile } from '~/utils'
import PlusIcon from '~icons/heroicons/plus'
import PencilIcon from '~icons/heroicons/pencil'
import PencilSquareIcon from '~icons/heroicons/pencil-square'
import TrashIcon from '~icons/heroicons/trash'
import BeakerIcon from '~icons/heroicons/beaker'
import ArrowPathIcon from '~icons/heroicons/arrow-path'
import MagnifyingGlassIcon from '~icons/heroicons/magnifying-glass'
import GlobeAltIcon from '~icons/heroicons/globe-alt'
import FolderIcon from '~icons/heroicons/folder'

defineProps({
  embedded: { type: Boolean, default: false },
})

const cardBelow = 1160
const tableSkeletonColumns: AdminTableSkeletonColumn[] = [
  { minWidth: 160 },
  { width: 90, type: 'badge', align: 'center' },
  { minWidth: 180 },
  { width: 90, type: 'badge', align: 'center' },
  { width: 150, align: 'center' },
  { width: 110, type: 'badge', align: 'center' },
  { minWidth: 160 },
  { width: 204, type: 'buttons', actionCount: 3, align: 'right', fixed: 'right' },
]

type HealthState = 'idle' | 'checking' | 'ok' | 'fail'

interface ProxyCheckResponse {
  data?: ProxyCheckResult
}

interface ProxyTestConfigResponse {
  data?: NetworkProxyTestConfig
}

const toast = useToast()
const globalConfigStore = useGlobalConfigStore()

const tableSize = computed(() => globalConfigStore.adminTable.size)
const toolbarControlSize = computed(() => (isMobile.value ? 'large' : tableSize.value))

const {
  loading,
  initialLoading,
  loadError,
  showList,
  pageData: proxyList,
  reload: reloadProxies,
} = useAdminPagedList<NetworkProxyItem>(async () => {
  const { data } = await loadProxyListReq({ showDefaultMsg: false })
  return { data, dataCount: data.length }
})
const testConfigReady = ref(false)
const testConfigLoading = ref(false)
const testConfigError = ref('')
const searchKey = ref('')
const typeFilter = ref<'all' | 'HTTP' | 'SOCKS'>('all')
const testTargetUrl = ref(DEFAULT_PROXY_TEST_TARGET_URL)
const testConnectTimeoutSecond = ref(DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND)
const testReadTimeoutSecond = ref(DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND)
const normalizedTestTargetUrl = computed(() => testTargetUrl.value.trim())
const persistedTestConfig = ref<NetworkProxyTestConfig>({
  targetUrl: DEFAULT_PROXY_TEST_TARGET_URL,
  connectTimeoutSecond: DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND,
  readTimeoutSecond: DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND,
})
const savingTestTarget = ref(false)
const testTargetDirty = computed(
  () =>
    normalizedTestTargetUrl.value !== persistedTestConfig.value.targetUrl ||
    testConnectTimeoutSecond.value !== persistedTestConfig.value.connectTimeoutSecond ||
    testReadTimeoutSecond.value !== persistedTestConfig.value.readTimeoutSecond
)

const matcher = shallowRef(createPinyinMatcher({ ignoreCase: true, splitByWhitespace: true }))
const matchedIds = shallowRef<Set<number> | null>(null)

const healthStates = reactive<Record<number, HealthState>>({})
const checkResults = reactive<Record<number, ProxyCheckResult>>({})
const checkingAll = ref(false)
const testConfigVersion = ref(0)

const resetCheckResults = () => {
  Object.keys(healthStates).forEach((id) => delete healthStates[Number(id)])
  Object.keys(checkResults).forEach((id) => delete checkResults[Number(id)])
}

watch([testTargetUrl, testConnectTimeoutSecond, testReadTimeoutSecond], () => {
  testConfigVersion.value += 1
  resetCheckResults()
})

const saveTestTarget = async () => {
  savingTestTarget.value = true
  try {
    const submittedConfig = {
      targetUrl: normalizedTestTargetUrl.value,
      connectTimeoutSecond: testConnectTimeoutSecond.value,
      readTimeoutSecond: testReadTimeoutSecond.value,
    }
    const response = (await saveProxyTestConfigReq(submittedConfig)) as ProxyTestConfigResponse
    const savedConfig = response.data || submittedConfig
    applyTestConfig(savedConfig)
    toast.success('代理测试设置已保存')
  } finally {
    savingTestTarget.value = false
  }
}

const editVisible = ref(false)
const editProxy = ref<NetworkProxyItem | null>(null)

const typeFilterOptions = [
  { label: '全部', value: 'all' },
  { label: 'HTTP', value: 'HTTP' },
  { label: 'SOCKS', value: 'SOCKS' },
]

const statusPopoverTrigger = computed(() => (isMobile.value ? 'click' : 'hover'))

watch([searchKey, proxyList], async () => {
  const keyword = searchKey.value.trim()
  if (!keyword) {
    matchedIds.value = null
    return
  }
  const lowerKeyword = keyword.toLowerCase()
  const localMatcher = matcher.value
  const results = await Promise.all(
    proxyList.value.map(async (proxy) => ({
      id: proxy.id,
      ok:
        (await localMatcher.isMatchKeyword(keyword, proxy.name)) ||
        proxy.host?.toLowerCase().includes(lowerKeyword) ||
        proxy.remark?.toLowerCase().includes(lowerKeyword) ||
        String(proxy.port ?? '').includes(lowerKeyword) ||
        proxy.type?.toLowerCase().includes(lowerKeyword) ||
        proxy.storageList.some((storage) => storage.name.toLowerCase().includes(lowerKeyword)),
    }))
  )
  if (searchKey.value.trim() !== keyword) return
  matchedIds.value = new Set(results.filter((r) => r.ok).map((r) => r.id))
})

const proxyListSearchResult = computed<NetworkProxyItem[]>(() => {
  let result = proxyList.value

  if (typeFilter.value !== 'all') {
    result = result.filter((item) => item.type === typeFilter.value)
  }

  const keyword = searchKey.value.trim()
  if (keyword) {
    const hits = matchedIds.value
    if (hits) {
      result = result.filter((item) => hits.has(item.id))
    }
  }

  return result
})

// el-table-plus 的 data 要求带索引签名的行类型, NetworkProxyItem 不含索引签名, 此处仅做展示层转换
const tableData = computed(
  () => proxyListSearchResult.value as unknown as Record<string, unknown>[]
)

const healthState = (id: number): HealthState => healthStates[id] || 'idle'

const healthBadgeType = (id: number) => {
  switch (healthState(id)) {
    case 'ok':
      return 'success'
    case 'fail':
      return 'danger'
    case 'checking':
      return 'primary'
    default:
      return 'neutral'
  }
}

const healthLabel = (id: number) => {
  switch (healthState(id)) {
    case 'ok':
      return `可用 · ${checkResults[id]?.costMs ?? 0}ms`
    case 'fail':
      return '不通'
    case 'checking':
      return '检测中'
    default:
      return '未检测'
  }
}

const healthPopoverVariant = (id: number) => {
  const state = healthState(id)
  if (state === 'ok') return 'success'
  if (state === 'fail') return 'error'
  return 'neutral'
}

const healthHeaderTitle = (id: number) => {
  const state = healthState(id)
  if (state === 'ok') return '代理连通'
  if (state === 'fail') return '代理不通'
  if (state === 'checking') return '正在检测'
  return '尚未检测'
}

const checkOne = async (proxy: NetworkProxyItem) => {
  if (healthStates[proxy.id] === 'checking') {
    return
  }
  const targetUrl = normalizedTestTargetUrl.value
  const configVersion = testConfigVersion.value
  healthStates[proxy.id] = 'checking'
  try {
    const res = (await checkProxyReq({
      proxyId: proxy.id,
      targetUrl: targetUrl || undefined,
      connectTimeoutSecond: testConnectTimeoutSecond.value,
      readTimeoutSecond: testReadTimeoutSecond.value,
    })) as ProxyCheckResponse
    if (testConfigVersion.value !== configVersion) {
      return
    }
    const result = res?.data
    if (result) {
      checkResults[proxy.id] = result
      healthStates[proxy.id] = result.success ? 'ok' : 'fail'
    } else {
      healthStates[proxy.id] = 'fail'
      checkResults[proxy.id] = {
        success: false,
        message: '检测请求未返回结果',
        costMs: 0,
        targetUrl: targetUrl || DEFAULT_PROXY_TEST_TARGET_URL,
      }
    }
  } catch {
    if (testConfigVersion.value !== configVersion) {
      return
    }
    healthStates[proxy.id] = 'fail'
    checkResults[proxy.id] = {
      success: false,
      message: '检测请求失败',
      costMs: 0,
      targetUrl: targetUrl || DEFAULT_PROXY_TEST_TARGET_URL,
    }
  }
}

const checkVisible = () => {
  proxyListSearchResult.value.forEach((proxy) => {
    void checkOne(proxy)
  })
}

const checkAll = async () => {
  checkingAll.value = true
  try {
    await Promise.allSettled(proxyListSearchResult.value.map((proxy) => checkOne(proxy)))
  } finally {
    checkingAll.value = false
  }
}

const openCreate = () => {
  editProxy.value = null
  editVisible.value = true
}

const openEdit = (proxy: NetworkProxyItem) => {
  editProxy.value = proxy
  editVisible.value = true
}

const deleteProxy = (proxy: NetworkProxyItem) => {
  deleteProxyReq(proxy.id)
    .then(() => {
      toast.success('删除成功')
      reloadProxies()
    })
    .catch(() => {})
}

const applyTestConfig = (config: NetworkProxyTestConfig) => {
  testTargetUrl.value = config.targetUrl || DEFAULT_PROXY_TEST_TARGET_URL
  testConnectTimeoutSecond.value =
    config.connectTimeoutSecond || DEFAULT_PROXY_TEST_CONNECT_TIMEOUT_SECOND
  testReadTimeoutSecond.value = config.readTimeoutSecond || DEFAULT_PROXY_TEST_READ_TIMEOUT_SECOND
  persistedTestConfig.value = {
    targetUrl: testTargetUrl.value,
    connectTimeoutSecond: testConnectTimeoutSecond.value,
    readTimeoutSecond: testReadTimeoutSecond.value,
  }
}

const loadTestConfig = async () => {
  if (testConfigLoading.value) return
  testConfigLoading.value = true
  try {
    const { data } = await loadProxyTestConfigReq()
    applyTestConfig(data)
    testConfigReady.value = true
    testConfigError.value = ''
  } catch (error) {
    testConfigError.value = getErrorMessage(error, '无法读取测试参数。')
  } finally {
    testConfigLoading.value = false
  }
}

watch(
  [proxyList, testConfigReady],
  () => {
    if (testConfigReady.value && !loadError.value) checkVisible()
  },
  { flush: 'post' }
)

onMounted(() => {
  void reloadProxies()
  void loadTestConfig()
})
</script>

<style scoped lang="scss">
@use '../storage/setting-dropdown' as sd;

.proxy-pool-panel {
  .toolbar {
    @apply flex flex-wrap items-center gap-3;

    .toolbar__search {
      @apply w-full;

      @screen sm {
        @apply w-56;
      }
    }

    .toolbar__segment {
      @apply w-full;

      @screen sm {
        @apply w-auto;
      }
    }
  }
}

.health-popover-header {
  @include sd.status-popover-header;
}

.health-popover-body {
  @include sd.status-popover-body;
}
</style>
