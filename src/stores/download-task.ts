import { defineStore } from 'pinia'
import type { DownloadFailureDiagnostics } from '~/types/download-task'

export interface FailedFileItem {
  name: string
  reason: string
  kind: 'file' | 'folder'
  path?: string
  diagnostics?: DownloadFailureDiagnostics
}

export type DownloadTaskStatus =
  | 'idle'
  | 'preparing'
  | 'processing'
  | 'zipping'
  | 'success'
  | 'partial'
  | 'error'

const useDownloadTaskStore = defineStore('downloadTask', () => {
  const visible = ref(false)
  const expanded = ref(true)
  const status = ref<DownloadTaskStatus>('idle')
  const progress = ref(0)
  const statusText = ref('')
  const totalFiles = ref(0)
  const processedFiles = ref(0)
  const currentFileName = ref('')
  const currentFileStartedAt = ref<number | null>(null)
  const packageName = ref('')
  const foundFiles = ref(0)
  const currentDir = ref('')
  const failedFiles = ref<FailedFileItem[]>([])
  let abortController: AbortController | null = null

  const isActive = computed(() => {
    const s = status.value
    return s === 'preparing' || s === 'processing' || s === 'zipping'
  })

  function createAbortController() {
    abortController = new AbortController()
    return abortController.signal
  }

  function abort() {
    abortController?.abort()
    abortController = null
    reset()
  }

  function reset() {
    visible.value = false
    expanded.value = true
    status.value = 'idle'
    progress.value = 0
    statusText.value = ''
    totalFiles.value = 0
    processedFiles.value = 0
    currentFileName.value = ''
    currentFileStartedAt.value = null
    packageName.value = ''
    foundFiles.value = 0
    currentDir.value = ''
    failedFiles.value = []
  }

  return {
    visible,
    expanded,
    status,
    progress,
    statusText,
    totalFiles,
    processedFiles,
    currentFileName,
    currentFileStartedAt,
    packageName,
    foundFiles,
    currentDir,
    failedFiles,
    isActive,
    createAbortController,
    abort,
    reset,
  }
})

export default useDownloadTaskStore
