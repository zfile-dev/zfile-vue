<template>
  <AdminSettingLayout
    :show-save-button="!dnsLoading && hasSaved"
    show-reset-button
    :save-loading="dnsSaving"
    :save-dirty="dirty"
    save-button-text="保存 DNS 设置"
    @reset="resetToSaved"
    @save="saveDnsSetting"
  >
    <AdminPageHeader title="DNS 设置" />

    <AdminSettingSkeleton
      v-if="dnsLoading"
      embedded
      status-card
      :groups="[{ header: false, rows: ['block', 'switch', 'input'] }]"
      save-bar
    />

    <AdminConfigLoadError v-else-if="!hasSaved" title="DNS 设置" @retry="loadDnsPageData" />
    <div v-else class="space-y-8">
      <AdminStatusCard
        title="DNS 解析"
        :status-text="statusText"
        :icon="GlobeAltIcon"
        :tone="statusTone"
        data-testid="dns-status-card"
      >
        <template #description>
          <span class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span v-if="dnsStatus?.dnsMode === 'custom'" class="min-w-0">
              正在使用自定义 DNS
              <code class="font-mono [overflow-wrap:anywhere]">{{
                dnsStatus.customDnsServer
              }}</code>
            </span>
            <span v-else>正在使用系统 DNS</span>
            <span aria-hidden="true">·</span>
            <span>{{ lastCheckText }}</span>
          </span>
        </template>
      </AdminStatusCard>

      <AdminSettingGroup id="dns-setting" variant="card">
        <AdminSettingRow title="DNS 模式" control-width="xl" class="zf-dns-row">
          <AdminRadioCardGroup
            v-model="dnsSetting.dnsMode"
            :options="DNS_MODE_OPTIONS"
            label="DNS 模式"
            test-id-prefix="dns-mode"
            class="w-full grid-cols-1 gap-2.5 sm:grid-cols-2"
            card-class="gap-2 rounded-zf-lg px-3.5 py-3 [&>span:last-child:empty]:hidden"
          >
            <template #default="{ option, selected }">
              <span v-if="option.value === 'system'" class="flex flex-wrap gap-1.5">
                <code v-for="server in systemDnsServers" :key="server" class="zf-dns-server">
                  {{ server }}
                </code>
                <span v-if="!systemDnsServers.length" class="text-xs text-placeholder">
                  未检测到
                </span>
              </span>
              <template v-else>
                <span class="text-xs leading-5 text-secondary">失败时回退到系统 DNS</span>
                <template v-if="selected">
                  <el-input
                    id="dns-setting-custom-server"
                    v-model="dnsSetting.customDnsServer"
                    placeholder="例如：223.5.5.5 或 223.5.5.5:53"
                    aria-label="自定义 DNS 地址"
                    :aria-invalid="customDnsError ? 'true' : undefined"
                    :aria-describedby="
                      customDnsError ? 'dns-setting-custom-server-error' : undefined
                    "
                    clearable
                  />
                  <span
                    v-if="customDnsError"
                    id="dns-setting-custom-server-error"
                    class="text-xs leading-5 text-danger"
                    role="alert"
                  >
                    {{ customDnsError }}
                  </span>
                  <span class="text-xs leading-5 text-secondary">
                    可带端口，IPv6 写作 [地址]:端口
                  </span>
                </template>
              </template>
            </template>
          </AdminRadioCardGroup>
        </AdminSettingRow>

        <AdminSettingRow
          title="登录后提示 DNS 异常"
          description="纯离线部署可关闭。"
          badge="立即生效"
          label-for="dns-setting-login-notify"
          control-width="auto"
        >
          <el-switch
            id="dns-setting-login-notify"
            :model-value="!dnsStatus?.loginNotifyDisabled"
            :loading="dnsNotifySaving"
            aria-label="登录后提示 DNS 异常"
            @change="handleNotifyToggle"
          />
        </AdminSettingRow>

        <AdminSettingRow
          title="连通性测试"
          :error="dnsTestError"
          description="用当前填写的配置解析测试域名，无需先保存。"
          label-for="dns-setting-test-domain"
          control-width="xl"
          class="zf-dns-row"
        >
          <div class="flex w-full min-w-0 gap-2">
            <el-input
              id="dns-setting-test-domain"
              v-model="dnsTestForm.domain"
              placeholder="例如：www.baidu.com"
              clearable
              class="min-w-0 flex-1"
            />
            <el-dropdown
              split-button
              trigger="click"
              :disabled="dnsTesting"
              data-testid="dns-test"
              @click="testDns(defaultTestMode)"
              @command="testDns"
            >
              {{ dnsTesting ? '测试中…' : '测试' }}
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="system">只测系统 DNS</el-dropdown-item>
                  <el-dropdown-item command="custom">只测自定义 DNS</el-dropdown-item>
                  <el-dropdown-item command="both">同时测试两种</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
          <template v-if="testRows.length" #extra>
            <div class="zf-dns-result" aria-live="polite" data-testid="dns-test-result">
              <div class="zf-dns-result__row zf-dns-result__row--head" aria-hidden="true">
                <span>DNS</span>
                <span>结果</span>
                <span>解析到的 IP</span>
                <span>耗时</span>
              </div>
              <div v-for="row in testRows" :key="row.label" class="zf-dns-result__row">
                <span class="text-primary">{{ row.label }}</span>
                <span>
                  <ZStatusBadge :type="row.success ? 'success' : 'danger'">
                    {{ row.success ? '成功' : '失败' }}
                  </ZStatusBadge>
                </span>
                <span
                  v-if="row.success"
                  class="flex min-w-0 flex-wrap gap-x-2 font-mono text-xs leading-5 text-regular"
                >
                  <span v-for="ip in row.ips" :key="ip" class="min-w-0 break-all">{{ ip }}</span>
                </span>
                <span v-else class="min-w-0 break-all text-danger">{{ row.detail }}</span>
                <span class="zf-dns-result__cost">{{ row.cost }}</span>
              </div>
            </div>
          </template>
        </AdminSettingRow>
      </AdminSettingGroup>
    </div>
  </AdminSettingLayout>
</template>

<script setup lang="ts">
import {
  getSystemDnsServersReq,
  loadDnsStatusReq,
  testDnsReq,
  updateDnsSettingReq,
} from '~/api/admin/admin-setting'
import type { DnsCheckResult, DnsResolveResult } from '~/api/admin/admin-setting'
import useDnsHealthStore from '~/stores/dns-health'
import { normalizeDnsStatus } from '~/utils/models/dns'
import { formatLocalDateTime } from '~/utils'
import AdminConfigLoadError from '~/components/admin/shared/AdminConfigLoadError.vue'
import useSnapshotDirty from '~/composables/admin/useSnapshotDirty'
import useUnsavedChangesGuard from '~/composables/admin/useUnsavedChangesGuard'

import GlobeAltIcon from '~icons/heroicons/globe-alt'
import AdminSettingSkeleton from '~/components/admin/shared/AdminSettingSkeleton.vue'
import AdminPageHeader from '~/components/admin/shared/AdminPageHeader.vue'
import AdminRadioCardGroup from '~/components/admin/shared/AdminRadioCardGroup.vue'
import AdminSettingGroup from '~/components/admin/shared/AdminSettingGroup.vue'
import AdminSettingLayout from '~/components/admin/shared/AdminSettingLayout.vue'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import AdminStatusCard from '~/components/admin/shared/AdminStatusCard.vue'
import type { AdminRadioCardOption } from '~/types/admin/radio-card'

const toast = useToast()

const DNS_MODE_OPTIONS: AdminRadioCardOption[] = [
  { value: 'system', title: '系统 DNS', description: '' },
  { value: 'custom', title: '自定义 DNS', description: '' },
]

const dnsHealthStore = useDnsHealthStore()

type DnsStatus = ReturnType<typeof normalizeDnsStatus>

const dnsStatus = ref<DnsStatus | null>(null)
const systemDnsServers = ref<string[]>([])
const dnsTestResult = ref<DnsCheckResult | null>(null)
const dnsLoading = ref(true)
const dnsSaving = ref(false)
const dnsTesting = ref(false)
const dnsNotifySaving = ref(false)
const dnsSetting = reactive({
  dnsMode: 'system',
  customDnsServer: '',
})
const dnsTestForm = reactive({
  domain: 'www.baidu.com',
})

const { dirty, hasSaved, markSaved, getSaved } = useSnapshotDirty(() => dnsSetting)
useUnsavedChangesGuard(dirty, {
  saving: dnsSaving,
  loading: dnsLoading,
  save: () => saveDnsSetting(),
})
const resetToSaved = () => {
  const saved = getSaved()
  if (!saved) return
  Object.assign(dnsSetting, saved)
  dnsTestResult.value = null
}

const syncDnsStatus = (data: unknown) => {
  const normalizedStatus = normalizeDnsStatus(data)
  dnsStatus.value = normalizedStatus
  dnsSetting.dnsMode = normalizedStatus.dnsMode
  dnsSetting.customDnsServer = normalizedStatus.customDnsServer
  markSaved()
  dnsHealthStore.updateStatus(normalizedStatus)
}

const loadSystemDnsServers = () => {
  return getSystemDnsServersReq()
    .then((response) => {
      systemDnsServers.value = response.data || []
    })
    .catch((error) => {
      console.error('获取系统 DNS 列表失败:', error)
    })
}

const loadDnsStatus = () => {
  return loadDnsStatusReq()
    .then((response) => {
      syncDnsStatus(response.data)
    })
    .catch((error) => {
      console.error('获取系统设置中的 DNS 状态失败:', error)
    })
}

const loadDnsPageData = () => {
  dnsLoading.value = true
  Promise.allSettled([loadDnsStatus(), loadSystemDnsServers()]).finally(() => {
    dnsLoading.value = false
  })
}

const customDnsError = ref('')
const dnsTestError = ref('')

watch(
  () => [dnsSetting.dnsMode, dnsSetting.customDnsServer],
  () => {
    customDnsError.value = ''
    dnsTestError.value = ''
  }
)

const saveDnsSetting = () => {
  if (dnsSaving.value || !dirty.value) return
  if (dnsSetting.dnsMode === 'custom' && !dnsSetting.customDnsServer.trim()) {
    customDnsError.value = '请输入自定义 DNS 地址。'
    nextTick(() => {
      const input = document.getElementById('dns-setting-custom-server')
      input?.scrollIntoView({ block: 'center' })
      input?.focus({ preventScroll: true })
    })
    return
  }

  dnsSaving.value = true
  return updateDnsSettingReq({
    dnsMode: dnsSetting.dnsMode,
    customDnsServer: dnsSetting.customDnsServer.trim(),
  })
    .then((response) => {
      syncDnsStatus(response.data)
      dnsTestResult.value = dnsStatus.value?.lastCheckDetails || null
      toast.success('DNS 设置已保存')
    })
    .catch((error) => {
      console.error('保存 DNS 设置失败:', error)
    })
    .finally(() => {
      dnsSaving.value = false
    })
}

// 仅更新提醒状态，以免重置未保存的 DNS 模式与地址表单
const handleNotifyToggle = (notifyEnabled: string | number | boolean) => {
  dnsNotifySaving.value = true
  dnsHealthStore
    .setLoginNotifyDisabled(!notifyEnabled)
    .then(() => {
      dnsStatus.value = dnsHealthStore.dnsStatus
      toast.success(notifyEnabled ? '已开启 DNS 登录提醒' : '已关闭 DNS 登录提醒')
    })
    .catch((e) => {
      console.error('[DnsSetting] 更新 DNS 登录提醒开关失败:', e)
    })
    .finally(() => {
      dnsNotifySaving.value = false
    })
}

const testDns = (mode = 'both') => {
  const customDnsServer = dnsSetting.customDnsServer.trim()
  dnsTestError.value = ''

  if ((mode === 'custom' || mode === 'both') && !customDnsServer) {
    dnsTestError.value = '请先在自定义 DNS 中填写地址。'
    return
  }

  dnsTesting.value = true
  testDnsReq({
    domain: dnsTestForm.domain?.trim(),
    mode,
    customDnsServer,
  })
    .then((response) => {
      dnsTestResult.value = response.data
      toast.success('DNS 测试完成')
    })
    .catch((error) => {
      console.error('DNS 测试失败:', error)
    })
    .finally(() => {
      dnsTesting.value = false
    })
}

const STATUS_META: Record<string, { text: string; tone: 'success' | 'warning' | 'danger' }> = {
  success: { text: '正常', tone: 'success' },
  warn: { text: '告警', tone: 'warning' },
  fail: { text: '异常', tone: 'danger' },
}

const statusMeta = computed(() => STATUS_META[dnsStatus.value?.lastCheckStatus || ''])
const statusText = computed(() => statusMeta.value?.text || '未检测')
const statusTone = computed(() => statusMeta.value?.tone || 'neutral')

const lastCheckText = computed(() => {
  const time = dnsStatus.value?.lastCheckTime
  return time ? `上次检测 ${formatLocalDateTime(time)}` : '尚未检测'
})

const defaultTestMode = computed(() =>
  dnsSetting.dnsMode === 'custom' && dnsSetting.customDnsServer.trim() ? 'both' : 'system'
)

const toTestRow = (label: string, result?: DnsResolveResult | null) => {
  if (!result || result.error === '未配置自定义 DNS') return null
  return {
    label,
    success: !!result.success,
    ips: result.ips?.length ? result.ips : ['无 IP'],
    detail: result.error || '未知错误',
    cost: result.success ? `${result.costMs || 0} ms` : '—',
  }
}

const testRows = computed(() => {
  const result = dnsTestResult.value
  if (!result) return []
  return [
    toTestRow('系统 DNS', result.systemResolve),
    toTestRow('自定义 DNS', result.customResolve),
  ].filter((row) => row !== null)
})

onMounted(() => {
  loadDnsPageData()
})
</script>

<style scoped>
.zf-dns-server {
  overflow-wrap: anywhere;
  @apply min-w-0 max-w-full rounded-zf-sm border border-border-light bg-zf-tile px-1.5 font-mono text-xs leading-5 text-regular;
}

.zf-dns-result {
  @apply w-full overflow-hidden rounded-zf-md border border-border-light text-sm;
}

.zf-dns-result__row {
  @apply grid items-center gap-x-3 border-t border-border-light px-3.5 py-2;
  grid-template-columns: 6rem 4rem minmax(0, 1fr) 3.5rem;
}

.zf-dns-result__row--head {
  @apply border-t-0 bg-zf-tile py-1.5 text-xs text-secondary;
}

.zf-dns-result__cost {
  @apply text-right text-xs text-secondary;
}

@container (max-width: 34rem) {
  .zf-dns-result__row {
    grid-template-columns: 5.5rem 3.5rem minmax(0, 1fr);
  }

  .zf-dns-result__row > :nth-child(4) {
    @apply hidden;
  }
}

@container (max-width: 40rem) {
  .zf-dns-row.zf-dns-row :deep(.zf-admin-setting-row__main) {
    @apply flex flex-col !items-stretch gap-3;
  }
}
</style>

<route lang="yaml">
meta:
  layout: admin
  name: DNS 设置
</route>
