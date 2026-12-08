import { reportDownloadLogBatchReq } from '~/api/home/download-log'
import useGlobalConfigStore from '~/stores/global-config'

interface DownloadLogPayload {
  storageKey?: string
  shareKey?: string
  path?: string
  downloadType: string
  fileCount: number
  fileList?: string | null
}

interface DownloadLogItem extends DownloadLogPayload {
  timestamp: number
}

type DownloadFileLike = string | { name?: string }

interface DownloadLogConfig {
  batchSize: number
  flushInterval: number
}

const logQueue: DownloadLogItem[] = []
let flushTimer: ReturnType<typeof setTimeout> | null = null

const getConfig = (): DownloadLogConfig => {
  const globalConfigStore = useGlobalConfigStore()
  const raw = (globalConfigStore.zfileConfig as { downloadLog?: unknown })?.downloadLog as
    | {
        batchSize?: unknown
        flushInterval?: unknown
      }
    | undefined

  const batchSize = Number(raw?.batchSize)
  const flushInterval = Number(raw?.flushInterval)

  return {
    batchSize: Number.isFinite(batchSize) && batchSize > 0 ? batchSize : 10,
    flushInterval: Number.isFinite(flushInterval) && flushInterval > 0 ? flushInterval : 3000,
  }
}

const flushLogs = async () => {
  if (flushTimer) {
    clearTimeout(flushTimer)
    flushTimer = null
  }
  if (logQueue.length === 0) return

  const logsToSend = logQueue.splice(0, logQueue.length)
  try {
    await reportDownloadLogBatchReq(logsToSend)
  } catch (e) {
    console.warn('[download-log] 批量上报失败', e)
  }
}

const queueLog = (params: DownloadLogPayload) => {
  logQueue.push({ ...params, timestamp: Date.now() })

  const config = getConfig()
  if (logQueue.length >= config.batchSize) {
    flushLogs()
  } else if (!flushTimer) {
    flushTimer = setTimeout(flushLogs, config.flushInterval)
  }
}

const normalizeFileList = (fileList: DownloadFileLike[] | null): string | null => {
  if (!fileList) {
    return null
  }
  return JSON.stringify(fileList.map((f) => (typeof f === 'string' ? f : f.name || '')))
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    if (logQueue.length > 0) {
      const blob = new Blob([JSON.stringify(logQueue)], {
        type: 'application/json',
      })
      navigator.sendBeacon('/api/log/download/batch', blob)
    }
  })
}

export default function useDownloadLog() {
  const reportFileDownload = (
    storageKey: string | undefined,
    path: string | undefined,
    downloadType: string,
    fileCount = 1,
    fileList: DownloadFileLike[] | null = null
  ) => {
    queueLog({
      storageKey,
      path,
      downloadType,
      fileCount,
      fileList: normalizeFileList(fileList),
    })
  }

  const reportShareDownload = (
    shareKey: string | undefined,
    path: string | undefined,
    downloadType: string,
    fileCount = 1,
    fileList: DownloadFileLike[] | null = null
  ) => {
    queueLog({
      shareKey,
      path,
      downloadType,
      fileCount,
      fileList: normalizeFileList(fileList),
    })
  }

  const reportPreview = (
    storageKey: string | undefined,
    shareKey: string | undefined,
    path: string | undefined
  ) => {
    queueLog({
      storageKey,
      shareKey,
      path,
      downloadType: 'preview',
      fileCount: 1,
    })
  }

  return {
    reportFileDownload,
    reportShareDownload,
    reportPreview,
    flushLogs,
  }
}
