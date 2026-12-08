import { readCssColorVar } from '~/utils/css-color'
import useDarks from '~/composables/useDarks'
import { CHART_PALETTE } from '~/constant/chart-colors'

export type KpiChartColorKey = 'storage' | 'user' | 'share' | 'short'

export interface DashboardChartColors {
  storage: string
  storageMuted: string
  user: string
  share: string
  short: string
  axisText: string
  splitLine: string
  tooltipBg: string
  centerText: string
}

const readColors = (): DashboardChartColors => ({
  storage: CHART_PALETTE.violet,
  storageMuted: readCssColorVar('--el-border-color-light', '#e4e7ed'),
  user: CHART_PALETTE.indigo,
  share: CHART_PALETTE.emerald,
  short: CHART_PALETTE.amber,
  axisText: readCssColorVar('--el-text-color-secondary', '#909399'),
  splitLine: readCssColorVar('--el-border-color-light', '#ebeef5'),
  tooltipBg: readCssColorVar('--el-bg-color', '#ffffff'),
  centerText: readCssColorVar('--el-text-color-primary', '#303133'),
})

export default function useDashboardChartColors() {
  const { isDark } = useDarks()
  const chartColors = ref<DashboardChartColors>(readColors())
  watch(isDark, () => nextTick(() => (chartColors.value = readColors())), { flush: 'post' })
  return { chartColors }
}

export const CHART_TOOLTIP_CSS =
  'box-shadow:var(--zf-shadow-popover);border-radius:var(--zf-radius-md);'
