import type { UploadTask } from '~/services/upload/types'

export interface UploadProgressAggregate {
  totalSize: number
  totalLoaded: number
  percent: number
}

export const formatUploadDuration = (ms?: number) => {
  if (!ms || ms <= 0) {
    return ''
  }

  const totalSeconds = Math.ceil(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours} 小时 ${minutes} 分钟`
  if (minutes > 0) return `${minutes} 分钟 ${seconds} 秒`
  return `${seconds} 秒`
}

export const parseUploadSpeedToBytes = (speed?: string) => {
  if (!speed || speed === '-') {
    return 0
  }

  const normalized = speed.replace(/\/s$/i, '').trim()
  const match = normalized.match(/^([\d.]+)\s*(B|KB|MB|GB|TB|PB)$/i)
  if (!match) {
    return 0
  }

  const value = Number(match[1])
  if (!Number.isFinite(value) || value <= 0) {
    return 0
  }

  const unit = match[2].toUpperCase()
  const unitMap: Record<string, number> = {
    B: 1,
    KB: 1024,
    MB: 1024 ** 2,
    GB: 1024 ** 3,
    TB: 1024 ** 4,
    PB: 1024 ** 5,
  }

  return value * (unitMap[unit] || 0)
}

export const aggregateUploadProgress = (tasks: UploadTask[]): UploadProgressAggregate => {
  let totalSize = 0
  let totalLoaded = 0

  for (const task of tasks) {
    if (task.status === 'finished') {
      totalSize += task.size || 0
      totalLoaded += task.size || 0
      continue
    }

    if (task.status === 'uploading' || task.status === 'waiting') {
      totalSize += task.size || 0
      totalLoaded += task.loaded || 0
    }
  }

  return {
    totalSize,
    totalLoaded,
    percent: totalSize > 0 ? Math.round((totalLoaded / totalSize) * 100) : 0,
  }
}
