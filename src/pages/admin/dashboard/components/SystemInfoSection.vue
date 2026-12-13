<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'

import { constant } from '~/constant'
import { CHART_PALETTE } from '~/constant/chart-colors'
import { getBuildInfoReq, type BuildInfo } from '~/api/admin/admin-monitor'
import type { DnsCheckStatus, DnsResolveResult, DnsStatusResult } from '~/api/admin/admin-setting'
import useDnsHealthStore from '~/stores/dns-health'
import AdminDashboardSection from '~/components/admin/shared/AdminDashboardSection.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'
import useDashboardFirstLoad from '~/composables/admin/dashboard/useDashboardFirstLoad'
import { formatRelativeTime } from '~/utils'

const dnsHealthStore = useDnsHealthStore()
const { dnsStatus } = storeToRefs(dnsHealthStore)

const { markSectionLoaded } = useDashboardFirstLoad()

const status = computed(() => dnsStatus.value as DnsStatusResult | null)

const backInfo = ref<BuildInfo | null>(null)
const dnsReady = ref(false)
const buildReady = ref(false)
const loading = computed(() => !dnsReady.value || !buildReady.value)

interface DnsStatusTone {
  label: string
  type: 'success' | 'warning' | 'danger' | 'neutral'
}

const DNS_STATUS_MAP: Record<DnsCheckStatus, DnsStatusTone> = {
  success: { label: '检测成功', type: 'success' },
  warn: { label: '存在告警', type: 'warning' },
  fail: { label: '检测失败', type: 'danger' },
  unknown: { label: '状态未知', type: 'neutral' },
}

const dnsTone = computed(() =>
  status.value?.lastCheckStatus ? DNS_STATUS_MAP[status.value.lastCheckStatus] : null
)

interface ResolveRow {
  label: string
  res: DnsResolveResult | null
}

const resolveRows = computed<ResolveRow[]>(() => [
  { label: '系统 DNS', res: status.value?.lastCheckDetails?.systemResolve ?? null },
  { label: '自定义 DNS', res: status.value?.lastCheckDetails?.customResolve ?? null },
])

const resolveText = (res: DnsResolveResult) =>
  res.ips?.length ? res.ips.join('、') : res.error || '-'

const resolveTitle = (res: DnsResolveResult) =>
  res.ips?.length ? res.ips.join(', ') : res.error || ''

const DASH = '—'
const showVal = (v?: string | null) => (v && v !== 'unknown' ? v : DASH)
const versionText = (v?: string | null) => {
  const value = showVal(v)
  return value === DASH ? value : `v${value}`
}

const loadDnsStatus = async () => {
  await dnsHealthStore.fetchStatus()
  dnsReady.value = true
}

const loadBuildInfo = async () => {
  try {
    const response = await getBuildInfoReq()
    backInfo.value = (response?.data ?? null) as BuildInfo | null
  } catch (error) {
    console.error('获取后端构建信息失败:', error)
  } finally {
    buildReady.value = true
  }
}

const refresh = async (manual = false) => {
  await Promise.allSettled(manual ? [loadDnsStatus(), loadBuildInfo()] : [loadDnsStatus()])
}

defineExpose({ refresh })

onMounted(async () => {
  await refresh(true)
  markSectionLoaded('system')
})
</script>

<template>
  <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
    <AdminDashboardSection id="dns" class="flex flex-col" rounded="xl" title="DNS 状态">
      <template #action>
        <router-link to="/admin/dns-setting" class="text-xs font-medium text-zp hover:underline">
          设置 →
        </router-link>
      </template>

      <div v-if="loading" class="space-y-3">
        <div
          v-for="i in 4"
          :key="`dns-skeleton-${i}`"
          class="h-5 animate-pulse rounded-zf-sm bg-zf-tile"
        />
      </div>

      <template v-else>
        <div class="mb-4 flex items-center gap-2.5">
          <span
            class="rounded-zf-md border border-border-light bg-zf-tile px-2.5 py-1 text-xs text-regular"
          >
            {{ status?.dnsMode === 'custom' ? '自定义 DNS' : '系统 DNS' }}
          </span>
          <span v-if="status?.customDnsServer" class="text-xs tabular-nums text-placeholder">
            {{ status.customDnsServer }}
          </span>
          <ZStatusBadge v-if="dnsTone" class="ml-auto" :type="dnsTone.type" size="sm" dot>
            {{ dnsTone.label }}
          </ZStatusBadge>
        </div>

        <template v-if="status?.lastCheckDetails">
          <div class="mb-3 text-xs text-placeholder">
            检测域名
            <span class="tabular-nums text-secondary">{{
              status.lastCheckDetails.domain || '-'
            }}</span>
            <template v-if="status.lastCheckTime">
              · {{ formatRelativeTime(status.lastCheckTime) }}检测
            </template>
          </div>
          <div class="flex-1 divide-y divide-border-light">
            <div
              v-for="row in resolveRows"
              :key="row.label"
              class="flex items-center gap-3 py-3 last:pb-0"
            >
              <span class="w-20 shrink-0 text-xs text-secondary">{{ row.label }}</span>
              <template v-if="row.res">
                <i-heroicons-check
                  v-if="row.res.success"
                  class="h-4 w-4 shrink-0"
                  :style="{ color: CHART_PALETTE.emerald }"
                />
                <i-heroicons-x-mark
                  v-else
                  class="h-4 w-4 shrink-0"
                  :style="{ color: CHART_PALETTE.rose }"
                />
                <span
                  class="truncate text-xs tabular-nums text-regular"
                  :title="resolveTitle(row.res)"
                >
                  {{ resolveText(row.res) }}
                </span>
                <span
                  v-if="row.res.costMs !== null"
                  class="ml-auto shrink-0 text-xs tabular-nums text-placeholder"
                >
                  {{ row.res.costMs }}ms
                </span>
              </template>
              <span v-else class="text-xs text-placeholder">未检测</span>
            </div>
          </div>
        </template>

        <div v-else class="flex flex-1 items-center justify-center py-8 text-sm text-placeholder">
          尚无检测结果
        </div>
      </template>
    </AdminDashboardSection>

    <AdminDashboardSection id="build-info" class="flex flex-col" rounded="xl" title="版本信息">
      <div v-if="loading" class="space-y-3">
        <div
          v-for="i in 4"
          :key="`build-skeleton-${i}`"
          class="h-5 animate-pulse rounded-zf-sm bg-zf-tile"
        />
      </div>

      <div
        v-else
        class="grid flex-1 grid-cols-1 divide-y divide-border-light sm:grid-cols-2 sm:divide-x sm:divide-y-0"
      >
        <div class="flex min-w-0 flex-col break-words pb-4 sm:pb-0 sm:pr-4">
          <div class="mb-2.5 flex items-center justify-between gap-2">
            <span class="text-xs font-medium text-secondary">服务端</span>
            <span class="text-sm font-semibold tabular-nums text-primary">
              {{ versionText(backInfo?.version) }}
            </span>
          </div>
          <dl class="flex flex-1 flex-col justify-between gap-2 py-1 text-xs">
            <div class="flex justify-between gap-2">
              <dt class="text-placeholder">提交</dt>
              <dd class="tabular-nums text-regular">{{ showVal(backInfo?.gitCommitId) }}</dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-placeholder">提交时间</dt>
              <dd class="tabular-nums text-regular">{{ showVal(backInfo?.gitCommitTime) }}</dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-placeholder">构建时间</dt>
              <dd class="tabular-nums text-regular">{{ showVal(backInfo?.buildTime) }}</dd>
            </div>
          </dl>
        </div>

        <div class="flex min-w-0 flex-col break-words pt-4 sm:pl-4 sm:pt-0">
          <div class="mb-2.5 flex items-center justify-between gap-2">
            <span class="text-xs font-medium text-secondary">前端</span>
            <span class="text-sm font-semibold tabular-nums text-primary">
              {{ versionText(constant.version) }}
            </span>
          </div>
          <dl class="flex flex-1 flex-col justify-between gap-2 py-1 text-xs">
            <div class="flex justify-between gap-2">
              <dt class="text-placeholder">提交</dt>
              <dd class="tabular-nums text-regular">{{ showVal(constant.frontGitSha) }}</dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-placeholder">提交时间</dt>
              <dd class="tabular-nums text-regular">{{ showVal(constant.frontCommitTime) }}</dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-placeholder">构建时间</dt>
              <dd class="tabular-nums text-regular">{{ showVal(constant.frontBuildTime) }}</dd>
            </div>
          </dl>
        </div>
      </div>
    </AdminDashboardSection>
  </div>
</template>
