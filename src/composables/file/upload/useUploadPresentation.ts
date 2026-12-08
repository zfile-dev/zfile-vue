import type { UploadTask } from '~/services/upload/types'
import useFileUpload from '~/composables/file/upload/useFileUpload'
import useRouterData from '~/composables/useRouterData'
import { fileSizeFormat, normalizeAbsolutePath } from '~/utils'
import {
  aggregateUploadProgress,
  formatUploadDuration,
  parseUploadSpeedToBytes,
} from '~/utils/uploadPresentation'

export type UploadPhase =
  | 'idle'
  | 'preparing'
  | 'uploading'
  | 'relay'
  | 'offline'
  | 'attention'
  | 'paused'
  | 'done'

export interface UploadTaskGroups {
  attention: UploadTask[]
  uploading: UploadTask[]
  paused: UploadTask[]
  queued: UploadTask[]
  finished: UploadTask[]
}

const normalizeDir = (path?: string) => normalizeAbsolutePath(path)

export const isRelayTask = (task: UploadTask) => {
  return (
    task.status === 'uploading' &&
    !!task.isProxyUpload &&
    (task.size > 0 ? task.loaded >= task.size : task.progress === 100)
  )
}

export const getUploadTaskPercent = (task: UploadTask) => {
  if (task.size > 0) {
    return Math.min(100, Math.floor(((task.loaded || 0) / task.size) * 100))
  }
  return task.status === 'finished' ? 100 : Math.round(task.progress || 0)
}

export const getUploadTaskRelativeDir = (task: UploadTask) => {
  const base = normalizeDir(task.uploadBasePath || task.uploadPath)
  const full = normalizeDir(task.uploadPath)
  if (full === base || !full.startsWith(base)) {
    return ''
  }
  return full.slice(base.length).replace(/^\/+|\/+$/g, '')
}

export const getUploadTaskBaseDir = (task: UploadTask) => {
  return normalizeDir(task.uploadBasePath || task.uploadPath)
}

export const getUploadTaskSpeedBytes = (task: UploadTask) => parseUploadSpeedToBytes(task.speed)

export const getUploadTaskEta = (task: UploadTask) => {
  const speed = getUploadTaskSpeedBytes(task)
  const remaining = Math.max(0, (task.size || 0) - (task.loaded || 0))
  if (task.status !== 'uploading' || speed <= 0 || remaining <= 0) {
    return ''
  }
  return formatUploadDuration(Math.round((remaining / speed) * 1000))
}

export default function useUploadPresentation() {
  const { uploadProgressInfoSorted, uploadPreparing, isUploadOffline, isNetworkPausedTask } =
    useFileUpload()
  const { currentPath } = useRouterData()

  const tasks = computed<UploadTask[]>(() => uploadProgressInfoSorted.value || [])

  const groups = computed<UploadTaskGroups>(() => {
    const result: UploadTaskGroups = {
      attention: [],
      uploading: [],
      paused: [],
      queued: [],
      finished: [],
    }
    for (const task of tasks.value) {
      if (task.status === 'error' || task.status === 'conflict') {
        result.attention.push(task)
      } else if (task.status === 'uploading') {
        result.uploading.push(task)
      } else if (task.status === 'finished') {
        result.finished.push(task)
      } else if (task.paused && !isNetworkPausedTask(task)) {
        result.paused.push(task)
      } else {
        result.queued.push(task)
      }
    }
    result.attention.sort((a, b) => (a.status === b.status ? 0 : a.status === 'error' ? -1 : 1))
    result.finished.sort((a, b) => (b.endTime || 0) - (a.endTime || 0))
    return result
  })

  const counts = computed(() => {
    const g = groups.value
    const error = g.attention.filter((task) => task.status === 'error').length
    const skipped = g.finished.filter((task) => task.skipped).length
    const relay = g.uploading.filter(isRelayTask).length
    return {
      total: tasks.value.length,
      error,
      conflict: g.attention.length - error,
      attention: g.attention.length,
      uploading: g.uploading.length,
      relay,
      queued: g.queued.length,
      paused: g.paused.length,
      finished: g.finished.length,
      skipped,
      active: g.uploading.length + g.queued.length,
    }
  })

  const phase = computed<UploadPhase>(() => {
    const c = counts.value
    if (uploadPreparing.value) {
      return 'preparing'
    }
    if (c.total === 0) {
      return 'idle'
    }
    if (isUploadOffline.value) {
      return 'offline'
    }
    if (c.active > 0) {
      return c.active === c.relay ? 'relay' : 'uploading'
    }
    if (c.attention > 0) {
      return 'attention'
    }
    if (c.paused > 0) {
      return 'paused'
    }
    return 'done'
  })

  const aggregate = computed(() => aggregateUploadProgress(tasks.value))
  const overallPercent = computed(() => {
    if (aggregate.value.totalSize > 0) {
      return Math.floor((aggregate.value.totalLoaded / aggregate.value.totalSize) * 100)
    }
    return phase.value === 'done' ? 100 : 0
  })

  const totalSpeedBytes = computed(() => {
    return groups.value.uploading.reduce((sum, task) => sum + getUploadTaskSpeedBytes(task), 0)
  })

  const totalSpeedText = computed(() => {
    return totalSpeedBytes.value > 0 ? `${fileSizeFormat(Math.round(totalSpeedBytes.value))}/s` : ''
  })

  const totalEtaText = computed(() => {
    const remaining = [...groups.value.uploading, ...groups.value.queued].reduce(
      (sum, task) => sum + Math.max(0, (task.size || 0) - (task.loaded || 0)),
      0
    )
    if (remaining <= 0 || totalSpeedBytes.value <= 0) {
      return ''
    }
    return formatUploadDuration(Math.round((remaining / totalSpeedBytes.value) * 1000))
  })

  const totalSizeText = computed(() => fileSizeFormat(aggregate.value.totalSize))
  const loadedSizeText = computed(() => fileSizeFormat(aggregate.value.totalLoaded))

  const currentDir = computed(() => normalizeDir(currentPath.value))

  const targetDirs = computed(() => {
    const dirs = new Set<string>()
    tasks.value.forEach((task) => dirs.add(getUploadTaskBaseDir(task)))
    return [...dirs]
  })

  const hasOtherTargetDirs = computed(() => {
    const dirs = targetDirs.value
    return dirs.length > 1 || (dirs.length === 1 && dirs[0] !== currentDir.value)
  })

  return {
    tasks,
    groups,
    counts,
    phase,
    overallPercent,
    totalSpeedText,
    totalEtaText,
    totalSizeText,
    loadedSizeText,
    currentDir,
    targetDirs,
    hasOtherTargetDirs,
  }
}
