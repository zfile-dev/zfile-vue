<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch, watchPostEffect } from 'vue'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import VChart from 'vue-echarts'
import AdminDashboardSection from '~/components/admin/shared/AdminDashboardSection.vue'
import useDarks from '~/composables/useDarks'
import { formatMonitorSpeed } from '~/utils/monitor-charts'
import { getMonitorTrendReq } from '~/api/admin/admin-monitor'
import type { MonitorTrendCustomRange } from '~/api/admin/admin-monitor'
import {
  buildMonitorTrendOption,
  MONITOR_METRIC_OPTIONS,
  MONITOR_RANGE_OPTIONS,
} from '~/composables/admin/dashboard/useDashboardMonitorTrend'
import type {
  DashboardMonitorMetric,
  DashboardMonitorRange,
} from '~/composables/admin/dashboard/useDashboardMonitorTrend'
import type { MonitorTrendPoint } from '~/types/admin/monitor'
import ZEmptyState from '~/components/ZEmptyState.vue'
import ZFilterSegment from '~/components/ZFilterSegment.vue'
import { useChartExport } from '~/composables/admin/dashboard/useChartExport'

use([CanvasRenderer, LineChart, GridComponent, TooltipComponent, LegendComponent])

const props = defineProps<{
  recentHistory: MonitorTrendPoint[]
  recentError: boolean
  recentLoading: boolean
  range: DashboardMonitorRange
  ewma: boolean
}>()

const emit = defineEmits<{
  retry: []
  'update:range': [value: DashboardMonitorRange]
  'update:ewma': [value: boolean]
}>()

const toast = useToast()
const { isDark } = useDarks()

const metric = ref<DashboardMonitorMetric>('resource')
const customStart = ref('')
const customEnd = ref('')

const trend = shallowRef<MonitorTrendPoint[]>([])
const displayedRange = ref<DashboardMonitorRange>(props.range)
const trendLoading = ref(false)
const trendError = ref(false)
const customRange = ref<MonitorTrendCustomRange>()
let requestId = 0
let historyPending = false

const isRecent = computed(() => props.range === 'recent')
const loading = computed(() =>
  isRecent.value ? props.recentLoading && !trend.value.length : trendLoading.value
)
const showError = computed(() =>
  isRecent.value ? props.recentError && !trend.value.length : trendError.value
)

const fetchTrend = async (silent = false) => {
  const range = props.range
  if (range === 'recent' || (range === 'custom' && !customRange.value)) return
  if (silent && historyPending) return

  const id = ++requestId
  historyPending = true
  trendLoading.value = !silent
  if (!silent) trendError.value = false
  try {
    const { data } = await getMonitorTrendReq(
      range === 'custom' ? 'recent' : range,
      range === 'custom' ? customRange.value : undefined
    )
    if (id !== requestId) return
    trend.value = data ?? []
    displayedRange.value = range
    trendError.value = false
  } catch {
    if (id === requestId) trendError.value = true
  } finally {
    if (id === requestId) {
      historyPending = false
      trendLoading.value = false
    }
  }
}

const queryCustomRange = () => {
  const start = new Date(customStart.value).getTime()
  const end = new Date(customEnd.value).getTime()
  if (!Number.isFinite(start) || !Number.isFinite(end)) return
  if (start > end) {
    toast.error('开始时间不能晚于结束时间')
    return
  }
  customRange.value = { start, end }
  void fetchTrend()
}

watch(
  () => props.range,
  (range) => {
    ++requestId
    historyPending = false
    trendLoading.value = false
    trendError.value = false
    customRange.value = undefined
    if (range === 'recent') {
      trend.value = props.recentHistory
      displayedRange.value = range
    } else if (range === 'custom') {
      trend.value = []
    } else {
      void fetchTrend()
    }
  },
  { immediate: true }
)
watch(
  () => props.recentHistory,
  (history) => {
    if (isRecent.value) trend.value = history
  }
)
onBeforeUnmount(() => {
  ++requestId
})

const netSummary = computed(() => {
  if (!trend.value.length) return null
  const ups = trend.value.map((p) => p.networkUploadSpeed).filter((v) => v != null)
  const downs = trend.value.map((p) => p.networkDownloadSpeed).filter((v) => v != null)
  const avg = (list: number[]) =>
    list.length ? list.reduce((sum, x) => sum + x, 0) / list.length : null
  return {
    upAvg: avg(ups),
    upMax: ups.length ? Math.max(...ups) : null,
    downAvg: avg(downs),
    downMax: downs.length ? Math.max(...downs) : null,
  }
})

const chartRef = ref<InstanceType<typeof VChart> | null>(null)
const chartOption = shallowRef<ReturnType<typeof buildMonitorTrendOption>>()
watchPostEffect(() => {
  chartOption.value = buildMonitorTrendOption({
    metric: metric.value,
    range: displayedRange.value,
    points: trend.value,
    ewma: props.ewma,
    isDark: isDark.value,
  })
})

const { exportChartPng } = useChartExport(isDark)

const exportTrend = () => {
  try {
    exportChartPng(chartRef.value, `monitor-${metric.value}`)
    toast.success('图片已导出')
  } catch (error) {
    console.error('导出监控趋势图失败:', error)
    toast.error('图表尚未就绪，请稍后重试')
  }
}

const metricSegmentOptions = MONITOR_METRIC_OPTIONS.map((m) => ({ label: m.label, value: m.key }))
const rangeSegmentOptions = MONITOR_RANGE_OPTIONS.map((r) => ({ label: r.label, value: r.key }))

const onEwmaChange = (val: string | number | boolean) => {
  emit('update:ewma', Boolean(val))
}

defineExpose({ reloadTrend: () => fetchTrend(true) })
</script>

<template>
  <AdminDashboardSection
    class="xl:col-span-2"
    rounded="xl"
    title="监控趋势"
    description="应用重启后趋势数据会清空"
  >
    <template #action>
      <div class="flex max-w-full flex-wrap items-center gap-2">
        <ZFilterSegment
          :model-value="metric"
          :options="metricSegmentOptions"
          aria-label="监控指标"
          @update:model-value="(v) => (metric = v as DashboardMonitorMetric)"
        />
        <ZFilterSegment
          :model-value="range"
          :options="rangeSegmentOptions"
          aria-label="时间范围"
          @update:model-value="(v) => emit('update:range', v as DashboardMonitorRange)"
        />
      </div>
    </template>

    <div
      v-if="range === 'custom'"
      class="mb-3 flex flex-col gap-2 rounded-zf-lg bg-zf-tile px-3.5 py-2.5 sm:flex-row sm:flex-wrap sm:items-center"
    >
      <input
        v-model="customStart"
        type="datetime-local"
        class="w-full min-w-0 rounded-zf-md border border-border bg-surface px-2.5 py-1.5 text-xs tabular-nums text-regular focus:border-zp focus:outline-none sm:w-auto sm:flex-1"
      />
      <span class="self-center text-xs text-placeholder sm:self-auto">至</span>
      <input
        v-model="customEnd"
        type="datetime-local"
        class="w-full min-w-0 rounded-zf-md border border-border bg-surface px-2.5 py-1.5 text-xs tabular-nums text-regular focus:border-zp focus:outline-none sm:w-auto sm:flex-1"
      />
      <el-button
        type="primary"
        class="self-start sm:self-auto"
        :disabled="!customStart || !customEnd"
        @click="queryCustomRange"
      >
        查询
      </el-button>
    </div>

    <div
      v-if="metric === 'network' && netSummary"
      class="mb-2 flex items-center gap-2 text-xs text-placeholder"
    >
      平均上行 {{ formatMonitorSpeed(netSummary.upAvg) }} · 峰值上行
      {{ formatMonitorSpeed(netSummary.upMax) }} · 平均下行
      {{ formatMonitorSpeed(netSummary.downAvg) }} · 峰值下行
      {{ formatMonitorSpeed(netSummary.downMax) }}
    </div>

    <div
      class="mb-2 flex items-center justify-end gap-3"
      :class="{ invisible: !trend.length || showError }"
    >
      <label class="flex select-none items-center gap-1.5 text-xs text-placeholder">
        平滑
        <el-switch :model-value="ewma" size="small" @update:model-value="onEwmaChange" />
      </label>
      <button
        type="button"
        class="flex items-center justify-center rounded-zf-md border border-border bg-surface p-1.5 text-secondary transition-[color,border-color,transform] hover:border-zp hover:text-zp active:scale-95"
        :disabled="loading"
        title="导出为 PNG"
        aria-label="导出为 PNG"
        @click="exportTrend"
      >
        <i-heroicons-photo class="h-4 w-4" />
      </button>
    </div>

    <div
      v-if="loading && !trend.length"
      class="relative flex h-[380px] items-center justify-center rounded-zf-lg bg-zf-tile"
      role="status"
    >
      <div class="zf-shimmer absolute inset-0 rounded-zf-lg" aria-hidden="true" />
      <span class="relative flex items-center gap-2 text-sm text-secondary">
        <span class="zf-spinner h-4 w-4" aria-hidden="true" />
        正在加载监控趋势…
      </span>
    </div>
    <ZEmptyState
      v-else-if="showError"
      class="h-[380px] rounded-zf-lg border border-dashed border-border"
      illustration="error"
      label="趋势数据加载失败"
      compact
    >
      <button
        type="button"
        class="text-xs text-zp hover:underline"
        @click="isRecent ? emit('retry') : fetchTrend()"
      >
        重试
      </button>
    </ZEmptyState>
    <ZEmptyState
      v-else-if="!trend.length"
      class="h-[380px] rounded-zf-lg border border-dashed border-border"
      illustration="chart"
      compact
      :label="range === 'custom' && !customRange ? '请选择时间范围后查询' : '该时间段暂无采样数据'"
    />
    <div v-else v-loading="loading" element-loading-text="正在加载监控趋势…" :aria-busy="loading">
      <VChart
        ref="chartRef"
        :option="chartOption"
        :update-options="{ notMerge: true }"
        autoresize
        class="h-[380px] w-full"
      />
    </div>
  </AdminDashboardSection>
</template>
