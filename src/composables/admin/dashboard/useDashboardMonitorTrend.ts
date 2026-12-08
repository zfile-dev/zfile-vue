import { readCssColorVar } from '~/utils/css-color'
import { CHART_TOOLTIP_CSS } from '~/composables/admin/dashboard/useDashboardChartColors'
import type { EChartsCoreOption } from 'echarts/core'
import { pad2 } from '~/utils'
import { CHART_PALETTE } from '~/constant/chart-colors'
import type { MonitorTrendRange } from '~/api/admin/admin-monitor'
import { ewmaSmooth, formatMonitorBytes, formatMonitorSpeed } from '~/utils/monitor-charts'
import type { MonitorTrendPoint } from '~/types/admin/monitor'

export type DashboardMonitorRange = MonitorTrendRange | 'custom'
export type DashboardMonitorMetric = 'resource' | 'network' | 'process'

export const MONITOR_RANGE_OPTIONS: ReadonlyArray<{ key: DashboardMonitorRange; label: string }> = [
  { key: 'recent', label: '实时' },
  { key: '1h', label: '1 小时' },
  { key: '6h', label: '6 小时' },
  { key: '24h', label: '24 小时' },
  { key: 'all', label: '全部' },
  { key: 'custom', label: '自定义' },
]

export const MONITOR_METRIC_OPTIONS: ReadonlyArray<{ key: DashboardMonitorMetric; label: string }> =
  [
    { key: 'resource', label: 'CPU / 内存' },
    { key: 'network', label: '网络速率' },
    { key: 'process', label: '进程占用' },
  ]

export const MONITOR_SERIES_COLORS = {
  cpu: CHART_PALETTE.indigo,
  memory: CHART_PALETTE.emerald,
  upload: CHART_PALETTE.amber,
  download: CHART_PALETTE.sky,
  processCpu: CHART_PALETTE.violet,
  processMemory: CHART_PALETTE.rose,
} as const

type TrendSeriesKey =
  | 'cpuUsage'
  | 'memoryUsage'
  | 'networkUploadSpeed'
  | 'networkDownloadSpeed'
  | 'processCpuUsage'
  | 'processMemoryUsage'

interface TrendTooltipParam {
  marker: string
  seriesName: string
  seriesIndex: number
  dataIndex: number
  axisValue: string
}

const formatAxisTime = (time: number, range: DashboardMonitorRange): string => {
  const d = new Date(time)
  if (range === 'recent') {
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`
  }
  if (range === 'all') {
    return `${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  }
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
}

export interface BuildMonitorTrendOptionParams {
  metric: DashboardMonitorMetric
  range: DashboardMonitorRange
  points: MonitorTrendPoint[]
  ewma: boolean
  isDark: boolean
}

export function buildMonitorTrendOption(params: BuildMonitorTrendOptionParams): EChartsCoreOption {
  const { metric, range, points, ewma } = params
  const axisTextColor = readCssColorVar('--el-text-color-secondary', '#909399')
  const splitLineColor = readCssColorVar('--el-border-color-light', '#ebeef5')
  const splitLineSoftColor = readCssColorVar('--el-border-color-lighter', '#f1f4f8')
  const tooltipBgColor = readCssColorVar('--el-bg-color', '#ffffff')
  const tooltipTextColor = readCssColorVar('--el-text-color-regular', '#606266')

  const labels = points.map((p) => formatAxisTime(p.time, range))

  const line = (name: string, key: TrendSeriesKey, color: string) => {
    const raw = points.map((p) => p[key] ?? null)
    return {
      name,
      type: 'line' as const,
      data: ewma ? ewmaSmooth(raw) : raw,
      _raw: raw,
      smooth: 0.25,
      symbol: points.length === 1 ? 'circle' : 'none',
      sampling: raw.includes(null) ? undefined : ('lttb' as const),
      lineStyle: { width: 1.8, color },
      itemStyle: { color },
      areaStyle: {
        color: {
          type: 'linear' as const,
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: `${color}22` },
            { offset: 1, color: `${color}00` },
          ],
        },
      },
    }
  }

  let series: ReturnType<typeof line>[]
  let yAxisMax: number | undefined
  let formatUnit: (value: number) => string
  if (metric === 'resource') {
    series = [
      line('CPU 使用率', 'cpuUsage', MONITOR_SERIES_COLORS.cpu),
      line('内存使用率', 'memoryUsage', MONITOR_SERIES_COLORS.memory),
    ]
    yAxisMax = 100
    formatUnit = (v) => `${v}%`
  } else if (metric === 'network') {
    series = [
      line('下行速率', 'networkDownloadSpeed', MONITOR_SERIES_COLORS.download),
      line('上行速率', 'networkUploadSpeed', MONITOR_SERIES_COLORS.upload),
    ]
    yAxisMax = undefined
    formatUnit = formatMonitorSpeed
  } else {
    series = [
      line('进程 CPU', 'processCpuUsage', MONITOR_SERIES_COLORS.processCpu),
      line('进程内存占比', 'processMemoryUsage', MONITOR_SERIES_COLORS.processMemory),
    ]
    yAxisMax = undefined
    formatUnit = (v) => `${v}%`
  }

  return {
    animation: false,
    tooltip: {
      trigger: 'axis',
      backgroundColor: tooltipBgColor,
      borderColor: splitLineColor,
      borderWidth: 1,
      padding: [10, 14],
      textStyle: { color: tooltipTextColor, fontSize: 12 },
      extraCssText: CHART_TOOLTIP_CSS,
      formatter: (params: unknown) => {
        const list = (Array.isArray(params) ? params : [params]) as TrendTooltipParam[]
        if (!list.length) return ''
        const rows = list
          .map((p) => {
            const value = series[p.seriesIndex]?._raw?.[p.dataIndex]
            return `${p.marker} ${p.seriesName}：<b>${value == null ? '—' : formatUnit(value)}</b>`
          })
          .join('<br/>')
        return `${list[0].axisValue ?? ''}<br/>${rows}`
      },
    },
    legend: {
      top: 0,
      left: 0,
      icon: 'circle',
      itemWidth: 8,
      itemHeight: 8,
      textStyle: { color: axisTextColor, fontSize: 12 },
    },
    grid: { left: 8, right: 28, top: 34, bottom: 4, containLabel: true },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: false,
      axisLine: { lineStyle: { color: splitLineColor } },
      axisTick: { show: false },
      axisLabel: { color: axisTextColor, fontSize: 11, hideOverlap: true },
    },
    yAxis: {
      type: 'value',
      max: yAxisMax,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: axisTextColor,
        fontSize: 11,
        formatter: metric === 'network' ? formatMonitorBytes : '{value}%',
      },
      splitLine: { lineStyle: { color: splitLineSoftColor } },
    },
    series,
  }
}

export function buildMonitorGaugeOption(
  value: number | null,
  color: string,
  name: string,
  _isDark?: boolean
): EChartsCoreOption {
  const detailColor = readCssColorVar('--el-text-color-primary', '#303133')
  const titleColor = readCssColorVar('--el-text-color-placeholder', '#a8abb2')
  const trackColor = readCssColorVar('--zf-tile-bg', '#eef1f5')
  return {
    series: [
      {
        type: 'gauge',
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 100,
        radius: '100%',
        center: ['50%', '58%'],
        progress: { show: true, width: 10, roundCap: true, itemStyle: { color } },
        axisLine: { roundCap: true, lineStyle: { width: 10, color: [[1, trackColor]] } },
        pointer: { show: false },
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: false },
        title: { show: true, offsetCenter: [0, '32%'], fontSize: 11, color: titleColor },
        detail: {
          valueAnimation: true,
          offsetCenter: [0, '-2%'],
          fontSize: 22,
          fontWeight: 600,
          color: detailColor,
          formatter: (v: number) => (value === null ? '—' : `${v.toFixed(1)}%`),
        },
        data: [{ value: value ?? 0, name }],
      },
    ],
  }
}
