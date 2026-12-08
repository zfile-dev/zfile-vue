<script setup lang="ts">
import type { EChartsCoreOption } from 'echarts/core'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, LegendComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import useDarks from '~/composables/useDarks'
import useDashboardChartColors, {
  CHART_TOOLTIP_CSS,
} from '~/composables/admin/dashboard/useDashboardChartColors'
import type { KpiDetail } from '~/api/admin/dashboard'
import ZEmptyState from '~/components/ZEmptyState.vue'
import { useChartExport } from '~/composables/admin/dashboard/useChartExport'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent])

const props = defineProps<{
  kpiDetail: KpiDetail | null
  loading: boolean
}>()

const { isDark } = useDarks()
const { chartColors } = useDashboardChartColors()

const trendLoading = computed(() => props.loading && !props.kpiDetail)

const trendChartRef = ref<InstanceType<typeof VChart> | null>(null)

const areaGradient = (color: string) => ({
  color: {
    type: 'linear',
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: `${color}26` },
      { offset: 1, color: `${color}00` },
    ],
  },
})

const trendOption = computed<EChartsCoreOption>(() => {
  const d = props.kpiDetail
  const c = chartColors.value
  if (!d) return {}
  const mk = (name: string, data: number[], color: string) => ({
    name,
    type: 'line',
    data,
    smooth: 0.35,
    symbol: 'circle',
    symbolSize: 5,
    showSymbol: false,
    lineStyle: { width: 2, color },
    itemStyle: { color },
    areaStyle: areaGradient(color),
  })
  return {
    tooltip: {
      trigger: 'axis',
      backgroundColor: c.tooltipBg,
      borderColor: c.splitLine,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: c.axisText, fontSize: 12 },
      extraCssText: CHART_TOOLTIP_CSS,
    },
    legend: {
      top: 0,
      left: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: c.axisText, fontSize: 12 },
    },
    grid: { left: 8, right: 28, top: 32, bottom: 4, containLabel: true },
    xAxis: {
      type: 'category',
      data: d.userTrend.map((x) => x.date.slice(5)),
      boundaryGap: false,
      axisLine: { lineStyle: { color: c.splitLine } },
      axisTick: { show: false },
      axisLabel: { color: c.axisText, fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: c.axisText, fontSize: 11 },
      splitLine: { lineStyle: { color: c.splitLine } },
    },
    series: [
      mk(
        '新增用户',
        d.userTrend.map((x) => x.count),
        c.user
      ),
      mk(
        '新增分享',
        d.shareTrend.map((x) => x.count),
        c.share
      ),
      mk(
        '新增短链',
        d.shortTrend.map((x) => x.count),
        c.short
      ),
    ],
  }
})

const toast = useToast()
const { exportChartPng } = useChartExport(isDark)

const exportTrend = () => {
  try {
    exportChartPng(trendChartRef.value, 'resource-trend')
  } catch (error) {
    console.error('[ResourceTrendSection] 导出图表失败', error)
    toast.error('图表未就绪')
    return
  }
  toast.success('图片已导出')
}
</script>

<template>
  <AdminDashboardSection
    title="资源新增趋势"
    description="近 14 天每日新增，不含已删除资源"
    rounded="xl"
  >
    <template #action>
      <button
        type="button"
        :disabled="trendLoading || !kpiDetail"
        class="flex items-center justify-center rounded-zf-md border border-border bg-surface p-1.5 text-secondary transition-[color,border-color,transform] hover:border-zp hover:text-zp active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
        title="导出为 PNG"
        aria-label="导出为 PNG"
        @click="exportTrend"
      >
        <i-heroicons-photo class="h-4 w-4" />
      </button>
    </template>
    <div v-if="trendLoading" class="h-[280px] animate-pulse rounded-zf-lg bg-zf-hover" />
    <ZEmptyState
      v-else-if="!kpiDetail"
      class="h-[280px]"
      illustration="chart"
      label="暂无趋势数据"
      compact
    />
    <VChart v-else ref="trendChartRef" class="h-[280px] w-full" :option="trendOption" autoresize />
  </AdminDashboardSection>
</template>
