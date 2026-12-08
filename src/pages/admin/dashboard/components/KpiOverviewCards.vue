<script setup lang="ts">
import type { EChartsCoreOption } from 'echarts/core'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import useDashboardFirstLoad from '~/composables/admin/dashboard/useDashboardFirstLoad'
import useDashboardChartColors, {
  CHART_TOOLTIP_CSS,
} from '~/composables/admin/dashboard/useDashboardChartColors'
import type { KpiChartColorKey } from '~/composables/admin/dashboard/useDashboardChartColors'
import ResourceTrendSection from '~/pages/admin/dashboard/components/ResourceTrendSection.vue'
import type { DashboardOverview, DashboardTrendItem, KpiDetail } from '~/api/admin/dashboard'
import ExtensionSlot from '~/components/common/ExtensionSlot.vue'

use([CanvasRenderer, LineChart, PieChart, GridComponent, TooltipComponent])

const props = defineProps<{
  overview: DashboardOverview | null
  loading: boolean
  kpiDetail: KpiDetail | null
}>()

const { markSectionLoaded } = useDashboardFirstLoad()

let kpiMarked = false
watch(
  () => props.loading,
  (loading) => {
    if (kpiMarked || loading) return
    kpiMarked = true
    markSectionLoaded('kpi')
  },
  { immediate: true }
)

const { chartColors } = useDashboardChartColors()

interface KpiItem {
  key: keyof DashboardOverview
  title: string
  href: string
  colorKey: KpiChartColorKey
  sub: (d: KpiDetail | null) => string
  trend?: (d: KpiDetail | null) => DashboardTrendItem[]
}

const items: KpiItem[] = [
  {
    key: 'storageCount',
    title: '存储源总数',
    href: '/admin/storage-list',
    colorKey: 'storage',
    sub: (d) => (d ? `启用 ${d.storageEnabledCount} · 禁用 ${d.storageDisabledCount}` : ''),
  },
  {
    key: 'userCount',
    title: '用户总数',
    href: '/admin/user-list',
    colorKey: 'user',
    sub: (d) => (d ? `近 7 日新增 ${d.userWeeklyNewCount}` : ''),
    trend: (d) => d?.userTrend ?? [],
  },
  {
    key: 'shareCount',
    title: '分享总数',
    href: '/admin/share-link',
    colorKey: 'share',
    sub: (d) => (d ? `当前有效 ${d.shareValidCount}` : ''),
    trend: (d) => d?.shareTrend ?? [],
  },
  {
    key: 'shortLinkCount',
    title: '短链总数',
    href: '/admin/download-link',
    colorKey: 'short',
    sub: (d) => (d ? `今日新增 ${d.shortTodayNewCount}` : ''),
    trend: (d) => d?.shortTrend ?? [],
  },
]

const initialLoading = computed(() => props.loading && !props.overview)

const sparkOptionMap = computed<Partial<Record<KpiChartColorKey, EChartsCoreOption>>>(() => {
  const c = chartColors.value
  const map: Partial<Record<KpiChartColorKey, EChartsCoreOption>> = {}
  for (const item of items) {
    const trend = item.trend?.(props.kpiDetail) ?? []
    if (!trend.length) continue
    const color = c[item.colorKey]
    map[item.colorKey] = {
      animation: false,
      grid: { left: 0, right: 0, top: 4, bottom: 2 },
      tooltip: {
        trigger: 'axis',
        confine: true,
        backgroundColor: c.tooltipBg,
        borderColor: c.splitLine,
        borderWidth: 1,
        padding: [10, 14],
        textStyle: { color: c.axisText, fontSize: 12 },
        extraCssText: CHART_TOOLTIP_CSS,
        formatter: (params: unknown) => {
          const p = (Array.isArray(params) ? params : [])[0] as
            | { axisValue?: string; value?: number }
            | undefined
          return p ? `${p.axisValue ?? ''}<br/><b>${p.value ?? 0}</b>` : ''
        },
      },
      xAxis: {
        type: 'category',
        show: false,
        boundaryGap: false,
        data: trend.map((t) => t.date.slice(5)),
      },
      yAxis: {
        type: 'value',
        show: false,
        min: (v: { min: number; max: number }) => Math.max(0, v.min - 1),
      },
      series: [
        {
          type: 'line',
          data: trend.map((t) => t.count),
          smooth: 0.4,
          symbol: 'none',
          lineStyle: { width: 2, color },
          itemStyle: { color },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: `${color}3d` },
                { offset: 1, color: `${color}00` },
              ],
            },
          },
        },
      ],
    }
  }
  return map
})

const storageRatio = computed(() => {
  const d = props.kpiDetail
  if (!d) return 0
  const total = d.storageEnabledCount + d.storageDisabledCount
  return total > 0 ? Math.round((d.storageEnabledCount / total) * 100) : 0
})

const ringOption = computed<EChartsCoreOption>(() => {
  const d = props.kpiDetail
  const c = chartColors.value
  if (!d) return {}
  return {
    animation: false,
    tooltip: {
      trigger: 'item',
      backgroundColor: c.tooltipBg,
      borderColor: c.splitLine,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: c.axisText, fontSize: 12 },
      extraCssText: CHART_TOOLTIP_CSS,
      formatter: (params: unknown) => {
        const p = params as { name?: string; value?: number }
        return `${p.name ?? ''}：${p.value ?? 0}`
      },
    },
    series: [
      {
        type: 'pie',
        radius: ['70%', '92%'],
        center: ['50%', '50%'],
        avoidLabelOverlap: false,
        label: {
          show: true,
          position: 'center',
          formatter: `${storageRatio.value}%`,
          fontSize: 13,
          fontWeight: 600,
          color: c.centerText,
        },
        emphasis: { disabled: true },
        data: [
          {
            name: '启用',
            value: d.storageEnabledCount,
            itemStyle: { color: c.storage, borderRadius: 3 },
          },
          {
            name: '禁用',
            value: d.storageDisabledCount,
            itemStyle: { color: c.storageMuted, borderRadius: 3 },
          },
        ],
      },
    ],
  }
})
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
      <router-link v-for="item in items" :key="item.key" :to="item.href" class="group block">
        <ZDataCard interactive padding="lg" rounded="xl" class="h-full">
          <div class="flex items-center justify-between gap-2">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span
                  class="h-2 w-2 shrink-0 rounded-full"
                  :style="{ backgroundColor: chartColors[item.colorKey] }"
                />
                <span class="truncate text-sm text-secondary">{{ item.title }}</span>
              </div>
              <div
                v-if="initialLoading"
                class="mt-3 h-8 w-24 animate-pulse rounded-zf-sm bg-zf-hover"
              />
              <div
                v-else-if="overview && overview[item.key] != null"
                v-count="overview[item.key]"
                class="mt-2 text-2xl font-semibold tabular-nums leading-9 text-primary"
              />
              <div v-else class="mt-2 text-2xl leading-9 text-placeholder">—</div>
              <div
                v-if="initialLoading"
                class="mt-2 h-4 w-32 animate-pulse rounded-zf-sm bg-zf-hover"
              />
              <div
                v-else
                class="mt-1.5 truncate text-xs text-secondary"
                :title="item.sub(kpiDetail)"
              >
                {{ item.sub(kpiDetail) || '\u00A0' }}
              </div>
            </div>
            <div
              v-if="!initialLoading && sparkOptionMap[item.colorKey]"
              class="h-14 w-20 sm:w-24 xl:w-28"
            >
              <VChart class="h-full w-full" :option="sparkOptionMap[item.colorKey]!" autoresize />
            </div>
            <div
              v-else-if="!initialLoading && item.colorKey === 'storage' && kpiDetail"
              class="h-16 w-16 shrink-0"
              :title="`启用占比 ${storageRatio}%`"
            >
              <VChart class="h-full w-full" :option="ringOption" autoresize />
            </div>
          </div>
        </ZDataCard>
      </router-link>

      <ExtensionSlot name="admin.dashboard.kpi-cards" :initial-loading="initialLoading" />
    </div>

    <ResourceTrendSection :kpi-detail="kpiDetail" :loading="loading" />
  </div>
</template>
