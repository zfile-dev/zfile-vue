import type { Ref } from 'vue'
import { readCssColorVar } from '~/utils/css-color'
import { downloadDataUrl } from '~/utils/download'
import { formatLocalDateTime } from '~/utils/models/time'

export interface ChartDataUrlSource {
  getDataURL?: (opts: Record<string, unknown>) => string
}

export const chartExportTimestamp = (): string =>
  (formatLocalDateTime(new Date()) as string).replace(/[: ]/g, '-')

export const useChartExport = (isDark: Ref<boolean>) => {
  const exportBgColor = (): string =>
    readCssColorVar('--el-bg-color', isDark.value ? '#18181b' : '#ffffff')

  const exportChartPng = (chart: ChartDataUrlSource | null | undefined, filePrefix: string) => {
    if (!chart?.getDataURL) {
      throw new Error('chart not ready')
    }
    const url = chart.getDataURL({ type: 'png', pixelRatio: 2, backgroundColor: exportBgColor() })
    downloadDataUrl(url, `${filePrefix}-${chartExportTimestamp()}.png`)
  }

  return { exportBgColor, exportChartPng }
}
