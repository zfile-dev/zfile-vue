import { fileSizeFormat } from '~/utils/models/file'

export const formatMonitorBytes = (value?: number | null) =>
  value == null ? '—' : fileSizeFormat(value, { zeroLabel: '0 B' })

export const formatMonitorSpeed = (value?: number | null) =>
  value == null ? '—' : `${formatMonitorBytes(value)}/s`

export const ewmaSmooth = (data: (number | null)[], alpha = 0.3): (number | null)[] => {
  let previous: number | null = null
  return data.map((value) => {
    if (value === null || previous === null) {
      previous = value
    } else {
      previous = alpha * value + (1 - alpha) * previous
    }
    return previous
  })
}
