<script setup lang="ts">
import ProBadge from '~/components/admin/shared/ProBadge.vue'
import { getExtensionContributions } from '~/extensions/registry'
import type { DashboardSecurityKpi } from '~/types/extension'
import AdminDashboardSection from '~/components/admin/shared/AdminDashboardSection.vue'
import useDashboardFirstLoad from '~/composables/admin/dashboard/useDashboardFirstLoad'
import { formatRelativeTime, formatUserAgent } from '~/utils'
import { CHART_PALETTE } from '~/constant/chart-colors'
import type { SecurityOverview } from '~/api/admin/dashboard'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ZStatusBadge from '~/components/ZStatusBadge.vue'

import ShieldCheckIcon from '~icons/heroicons/shield-check'
import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle'

const props = defineProps<{
  data: SecurityOverview | null
  loading: boolean
}>()

const { markSectionLoaded } = useDashboardFirstLoad()

let securityMarked = false
watch(
  () => props.loading,
  (loading) => {
    if (securityMarked || loading) return
    securityMarked = true
    markSectionLoaded('security')
  },
  { immediate: true }
)

const kpis = computed<DashboardSecurityKpi[]>(() => [
  {
    label: '今日成功登录',
    key: 'todayLoginCount' as const,
    icon: ShieldCheckIcon,
    href: '/admin/login-log',
    color: CHART_PALETTE.emerald,
    authorized: true,
    lockLabel: '',
  },
  {
    label: '今日登录失败',
    key: 'todayLoginFailCount' as const,
    icon: ExclamationTriangleIcon,
    href: '/admin/login-log',
    color: CHART_PALETTE.rose,
    authorized: true,
    lockLabel: '',
  },
  ...getExtensionContributions('dashboardSecurityKpis').flatMap((kpis) => kpis()),
])

const valueOf = (key: DashboardSecurityKpi['key']) => props.data?.[key] ?? 0

const recentLogins = computed(() => props.data?.recentLogins ?? [])

const initialLoading = computed(() => props.loading && !props.data)
</script>

<template>
  <AdminDashboardSection id="security" title="安全概览" rounded="xl">
    <template #action>
      <router-link to="/admin/login-log" class="text-xs font-medium text-zp hover:underline">
        查看日志 →
      </router-link>
    </template>

    <div class="grid grid-cols-2 gap-4 xl:grid-cols-4">
      <template v-if="initialLoading">
        <div
          v-for="i in 4"
          :key="`kpi-skeleton-${i}`"
          class="h-[4.75rem] animate-pulse rounded-zf-lg bg-zf-hover"
        />
      </template>

      <template v-else>
        <template v-for="kpi in kpis" :key="kpi.label">
          <router-link
            v-if="!kpi.authorized && kpi.lockHref"
            :to="kpi.lockHref"
            class="group flex items-center gap-2.5 rounded-zf-lg border border-dashed border-border bg-zf-tile px-3 py-3 transition-colors hover:border-warning hover:bg-warning-soft sm:gap-3.5 sm:px-4 sm:py-3.5"
          >
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-lg bg-zf-hover text-placeholder transition-colors group-hover:text-warning sm:h-10 sm:w-10"
            >
              <i-heroicons-lock-closed class="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs text-placeholder">{{ kpi.label }}</span>
                <ProBadge :tier="kpi.proTier" />
              </div>
              <div class="mt-1 text-xs text-placeholder">
                {{ kpi.lockLabel }}为 {{ kpi.proTier === 'max' ? 'Max 版' : 'Pro 版' }}功能
                <span class="text-placeholder">→</span>
              </div>
            </div>
          </router-link>

          <router-link
            v-if="kpi.authorized"
            :to="kpi.href"
            class="flex items-center gap-2.5 rounded-zf-lg border border-border-light bg-surface px-3 py-3 sm:gap-3.5 sm:px-4 sm:py-3.5"
          >
            <span
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-lg sm:h-10 sm:w-10"
              :style="{ backgroundColor: `${kpi.color}14`, color: kpi.color }"
            >
              <component :is="kpi.icon" class="h-4 w-4 sm:h-5 sm:w-5" />
            </span>
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="text-xs text-placeholder">{{ kpi.label }}</span>
                <ProBadge v-if="kpi.pro" :tier="kpi.proTier" />
              </div>
              <div
                v-if="data"
                v-count="valueOf(kpi.key)"
                class="mt-0.5 text-xl font-semibold tabular-nums text-primary"
              />
              <div v-else class="mt-0.5 text-xl text-placeholder">—</div>
            </div>
          </router-link>
        </template>
      </template>
    </div>

    <h3 class="mb-3 mt-6 text-sm font-medium text-regular">最近登录记录</h3>
    <div v-if="initialLoading" class="space-y-2.5">
      <div
        v-for="i in 5"
        :key="`login-skeleton-${i}`"
        class="h-10 animate-pulse rounded-zf-md bg-zf-hover"
      />
    </div>
    <ZEmptyState v-else-if="!data" illustration="error" label="登录记录读取失败" compact />
    <ZEmptyState
      v-else-if="recentLogins.length === 0"
      illustration="log"
      label="暂无登录记录"
      compact
    />
    <div v-else class="overflow-x-auto">
      <table class="w-full text-xs">
        <thead>
          <tr class="border-b border-border-light text-left text-xs text-placeholder">
            <th class="pb-2.5 pr-4 font-medium">时间</th>
            <th class="pb-2.5 pr-4 font-medium">用户</th>
            <th class="pb-2.5 pr-4 font-medium">来源 IP</th>
            <th class="pb-2.5 pr-4 font-medium">设备</th>
            <th class="pb-2.5 font-medium">结果</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, i) in recentLogins"
            :key="`${row.ip ?? '-'}-${row.loginTime ?? i}`"
            class="border-b border-border-extra-light transition-colors last:border-0 hover:bg-zf-hover"
          >
            <td
              class="whitespace-nowrap py-3 pr-4 tabular-nums text-secondary"
              :title="row.loginTime ?? ''"
            >
              {{ formatRelativeTime(row.loginTime) }}
            </td>
            <td class="py-3 pr-4 font-medium text-regular">{{ row.username || '-' }}</td>
            <td class="py-3 pr-4 tabular-nums text-secondary">{{ row.ip || '-' }}</td>
            <td
              class="max-w-[220px] truncate py-3 pr-4 text-secondary"
              :title="row.userAgent ?? ''"
            >
              {{ formatUserAgent(row.userAgent) }}
            </td>
            <td class="py-3">
              <ZStatusBadge :type="row.success ? 'success' : 'danger'" size="sm" dot>
                {{ row.success ? '成功' : '失败' }}
              </ZStatusBadge>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </AdminDashboardSection>
</template>
