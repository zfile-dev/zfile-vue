import { ref, onMounted, onUnmounted, computed, nextTick, shallowRef, watch } from 'vue'
import { runBlockingTask } from '~/composables/useBlockingTask'
import {
  getLogFilesReq,
  getLogLevelsReq,
  setLogLevelReq,
  getLogTailReq,
  getLogContentReq,
  downloadLogFileReq,
} from '~/api/admin/admin-log'
import useGlobalConfigStore from '~/stores/global-config'
import useSystemLogDownload from '~/composables/admin/useSystemLogDownload'
import { getToken, getTokenKey } from '~/utils/auth'
import { downloadResponseBlob } from '~/utils/download'
import { fileSizeFormat } from '~/utils'
import { getScrollBehavior } from '~/utils/motion'
import { appendLogLines, logEntryText } from '~/utils/log-entry'
import type {
  LogEntry,
  LogFileDescriptor,
  LogLevelName,
  LogLogger,
  LogContentResult,
} from '~/types/admin/log'

export const MAX_ENTRIES = 5000
const DEFAULT_LEVELS = ['TRACE', 'DEBUG', 'INFO', 'WARN', 'ERROR', 'OFF']
export const LOG_FILTER_LEVELS: LogLevelName[] = ['ERROR', 'WARN', 'INFO', 'DEBUG']

export default function useLogMonitor() {
  const toast = useToast()
  const globalConfigStore = useGlobalConfigStore()
  const { downloadSystemLogs } = useSystemLogDownload({ source: 'LogMonitor' })

  const logFiles = ref<LogFileDescriptor[]>([])
  const logFilesLoading = ref(true)
  const loggers = ref<LogLogger[]>([])
  const levelsLoading = ref(false)
  const changingLevel = ref(false)
  let levelSequence = 0
  let disposed = false
  const durationMinutes = ref(0)
  const availableLevels = ref<string[]>(DEFAULT_LEVELS)
  const activeFile = ref('')
  const showLevelDrawer = ref(false)
  const showMobileSearch = ref(false)
  const mobileSearchInput = ref<{ focus: () => void } | null>(null)

  const entries = shallowRef<LogEntry[]>([])
  const isConnected = ref(false)
  const usePolling = ref(false)
  const following = ref(true)
  const unseenCount = ref(0)
  const filterKeyword = ref('')
  const activeLevels = ref<LogLevelName[]>([])
  const expandedStacks = ref(new Set<number>())

  const logContainerRef = ref<HTMLElement | null>(null)
  let ws: WebSocket | null = null
  let heartbeatTimer: ReturnType<typeof setInterval> | null = null
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null
  let pollingTimer: ReturnType<typeof setInterval> | null = null
  let pollingOffset = 0
  let reconnectAttempts = 0
  let errorCursor = -1
  const MAX_RECONNECT_ATTEMPTS = 3

  const keyword = computed(() => filterKeyword.value.trim().toLowerCase())

  const levelCounts = computed(() => {
    const counts: Record<LogLevelName, number> = { TRACE: 0, DEBUG: 0, INFO: 0, WARN: 0, ERROR: 0 }
    for (const entry of entries.value) {
      if (entry.level) counts[entry.level]++
    }
    return counts
  })

  const filteredEntries = computed(() => {
    const levels = activeLevels.value
    const word = keyword.value
    if (!levels.length && !word) return entries.value
    return entries.value.filter((entry) => {
      if (levels.length && (!entry.level || !levels.includes(entry.level))) return false
      if (word && !logEntryText(entry).toLowerCase().includes(word)) return false
      return true
    })
  })

  const errorEntryIds = computed(() =>
    filteredEntries.value.filter((entry) => entry.level === 'ERROR').map((entry) => entry.id)
  )

  const activeLogFile = computed(() => {
    return logFiles.value.find((file) => file.fileKey === activeFile.value)
  })

  const connectionStatus = computed(() => {
    if (isConnected.value) {
      const serverUrl = new URL(globalConfigStore.serverAddress)
      const proto = serverUrl.protocol === 'https:' ? 'WSS' : 'WS'
      return `${proto} 已连接`
    }
    if (usePolling.value) {
      return 'HTTP 轮询中'
    }
    if (logFilesLoading.value) return '加载中…'
    if (activeFile.value) return '连接中…'
    return '未连接'
  })

  const connectionTone = computed<'success' | 'warning' | 'danger' | 'neutral'>(() => {
    if (isConnected.value) return 'success'
    if (usePolling.value) return 'warning'
    if (logFilesLoading.value || activeFile.value) return 'neutral'
    return 'danger'
  })

  onMounted(() => fetchLogFiles())

  onUnmounted(() => {
    disposed = true
    levelSequence++
    closeWebSocket()
    stopPolling()
  })

  watch(showMobileSearch, (val) => {
    if (val) {
      nextTick(() => {
        mobileSearchInput.value?.focus()
      })
    }
  })

  watch([activeLevels, keyword], () => {
    errorCursor = -1
    if (following.value) scrollToBottom()
  })

  const fetchLogFiles = async () => {
    try {
      const res = await getLogFilesReq()
      if (Array.isArray(res.data)) {
        logFiles.value = res.data
        if (logFiles.value.length > 0 && !activeFile.value) {
          selectFile(logFiles.value[0].fileKey)
        }
      }
    } catch (e) {
      console.error('Failed to load log files', e)
    } finally {
      logFilesLoading.value = false
    }
  }

  const fetchLogLevels = async () => {
    if (disposed || !showLevelDrawer.value || changingLevel.value) return
    const request = ++levelSequence
    levelsLoading.value = !loggers.value.length
    try {
      const res = await getLogLevelsReq()
      if (request === levelSequence && res.data) {
        availableLevels.value = res.data.levels || DEFAULT_LEVELS
        loggers.value = res.data.loggers || []
      }
    } catch {
      if (request === levelSequence) toast.error('未能刷新日志级别')
    } finally {
      if (request === levelSequence) levelsLoading.value = false
    }
  }

  watch(showLevelDrawer, (open, _, onCleanup) => {
    if (!open) return
    durationMinutes.value = 0
    void fetchLogLevels()
    const timer = setInterval(() => {
      if (loggers.value.some((item) => item.expiresAt && item.expiresAt <= Date.now())) {
        void fetchLogLevels()
      }
    }, 5000)
    onCleanup(() => {
      levelSequence++
      levelsLoading.value = false
      clearInterval(timer)
    })
  })

  const handleLevelChange = async (loggerName: string, level: string) => {
    if (disposed || changingLevel.value) return
    levelSequence++
    changingLevel.value = true
    const minutes = durationMinutes.value
    try {
      await setLogLevelReq(loggerName, level, minutes || undefined)
      toast.success(
        `已设置 ${loggerName} 为 ${level}${minutes ? '，' + minutes + ' 分钟后恢复' : ''}`
      )
    } catch {
      toast.error('设置日志级别失败')
    } finally {
      changingLevel.value = false
      await fetchLogLevels()
    }
  }

  const selectFile = (fileKey: string) => {
    if (activeFile.value === fileKey) return
    activeFile.value = fileKey
    clearLogs()
    following.value = true
    reconnectAttempts = 0
    initConnection()
  }

  const initConnection = () => {
    closeWebSocket()
    stopPolling()

    if (window.WebSocket) {
      initWebSocket()
    } else {
      startPolling()
    }
  }

  const initWebSocket = () => {
    const serverUrl = new URL(globalConfigStore.serverAddress)
    const protocol = serverUrl.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = serverUrl.host
    const token = getToken()
    const url = `${protocol}//${host}/api/admin/log/ws`

    ws = new WebSocket(url, token ? [`${getTokenKey()}.${token}`] : [])

    ws.onopen = () => {
      isConnected.value = true
      usePolling.value = false
      reconnectAttempts = 0
      startHeartbeat()
      subscribeLog(activeFile.value)
    }

    ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        handleWsMessage(data)
      } catch (e) {
        console.error('WS Parse Error', e)
      }
    }

    ws.onclose = (e) => {
      isConnected.value = false
      stopHeartbeat()
      if (e.code !== 1000) {
        reconnectAttempts++
        if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
          console.warn('WebSocket 连接失败，切换到 HTTP 轮询')
          startPolling()
        } else {
          reconnectTimer = setTimeout(() => initWebSocket(), 2000 * reconnectAttempts)
        }
      }
    }

    ws.onerror = () => {
      isConnected.value = false
    }
  }

  const closeWebSocket = () => {
    if (ws) {
      ws.close(1000)
      ws = null
    }
    stopHeartbeat()
    if (reconnectTimer) {
      clearTimeout(reconnectTimer)
      reconnectTimer = null
    }
  }

  const startHeartbeat = () => {
    stopHeartbeat()
    heartbeatTimer = setInterval(() => {
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'PING' }))
      }
    }, 30000)
  }

  const stopHeartbeat = () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer)
      heartbeatTimer = null
    }
  }

  const subscribeLog = (fileKey: string) => {
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(
        JSON.stringify({
          type: 'SUBSCRIBE',
          fileKey: fileKey,
          tailLines: 200,
        })
      )
    }
  }

  const handleWsMessage = (data: any) => {
    if (data.type === 'PONG') return

    if (data.type === 'LOG_BATCH') {
      if (data.fileKey !== activeFile.value) return
      appendLogs(data.lines)
    }

    if (data.type === 'ERROR') {
      toast.error(data.message)
    }
  }

  const applyContent = (content: LogContentResult | undefined, fallbackOffset: number) => {
    if (content?.lines?.length) appendLogs(content.lines)
    return content?.nextOffset || fallbackOffset
  }

  const startPolling = async () => {
    usePolling.value = true
    const fileKey = activeFile.value

    try {
      const res = await getLogTailReq(fileKey, 200)
      pollingOffset = applyContent(res.data, 0)
    } catch (e) {
      console.error('Initial tail failed', e)
    }

    pollingTimer = setInterval(async () => {
      try {
        const res = await getLogContentReq(fileKey, pollingOffset, 100)
        pollingOffset = applyContent(res.data, pollingOffset)
      } catch (e) {
        console.error('Polling error', e)
      }
    }, 2000)
  }

  const stopPolling = () => {
    if (pollingTimer) {
      clearInterval(pollingTimer)
      pollingTimer = null
    }
    usePolling.value = false
  }

  const appendLogs = (newLines: string[]) => {
    if (!newLines || newLines.length === 0) return

    const before = entries.value.length
    let next = appendLogLines(entries.value, newLines)
    const added = next.length - before
    if (next.length > MAX_ENTRIES) {
      next = next.slice(next.length - MAX_ENTRIES)
    }
    entries.value = next

    if (following.value) {
      scrollToBottom()
    } else if (added > 0) {
      unseenCount.value += added
    }
  }

  const clearLogs = () => {
    entries.value = []
    expandedStacks.value = new Set()
    unseenCount.value = 0
    errorCursor = -1
  }

  const toggleLevel = (level: LogLevelName | null) => {
    if (!level) {
      activeLevels.value = []
      return
    }
    const current = activeLevels.value
    activeLevels.value = current.includes(level)
      ? current.filter((item) => item !== level)
      : [...current, level]
  }

  const resetFilters = () => {
    activeLevels.value = []
    filterKeyword.value = ''
  }

  const toggleStack = (id: number) => {
    const next = new Set(expandedStacks.value)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    expandedStacks.value = next
  }

  const setFollowing = (value: boolean) => {
    following.value = value
    if (value) {
      unseenCount.value = 0
      scrollToBottom()
    }
  }

  const jumpToNextError = () => {
    const ids = errorEntryIds.value
    const container = logContainerRef.value
    if (!ids.length || !container) return
    errorCursor = (errorCursor + 1) % ids.length
    following.value = false
    container
      .querySelector(`[data-log-entry-id="${ids[errorCursor]}"]`)
      ?.scrollIntoView({ block: 'center', behavior: getScrollBehavior() })
  }

  const downloadCurrentLog = () => {
    if (!activeFile.value) {
      toast.warning('请先选择日志文件')
      return
    }

    const targetFile = activeFile.value
    const fileName = activeLogFile.value?.fileName || targetFile
    runBlockingTask(() => downloadLogFileReq(targetFile), { text: '正在下载当前日志…' })
      .then((res) => {
        console.info('[LogMonitor] 开始下载当前日志:', fileName)
        downloadResponseBlob(res, decodeURI(fileName))
        toast.success('已开始下载')
      })
      .catch((res) => {
        toast.error('下载当前日志失败：' + (res.message || '未知错误'))
      })
  }

  const scrollToBottom = () => {
    nextTick(() => {
      if (logContainerRef.value) {
        logContainerRef.value.scrollTop = logContainerRef.value.scrollHeight
      }
    })
  }

  const handleScroll = () => {
    if (!logContainerRef.value) return
    const { scrollTop, scrollHeight, clientHeight } = logContainerRef.value
    const atBottom = scrollHeight - scrollTop - clientHeight <= 50
    if (atBottom) {
      following.value = true
      unseenCount.value = 0
    } else {
      following.value = false
    }
  }

  const formatSize = (bytes: number | null) => fileSizeFormat(bytes ?? 0, { zeroLabel: '0 B' })

  return {
    logFiles,
    logFilesLoading,
    loggers,
    levelsLoading,
    availableLevels,
    durationMinutes,
    activeFile,
    activeLogFile,
    showLevelDrawer,
    showMobileSearch,
    mobileSearchInput,
    entries,
    filteredEntries,
    levelCounts,
    activeLevels,
    expandedStacks,
    errorEntryIds,
    following,
    unseenCount,
    filterKeyword,
    keyword,
    logContainerRef,
    connectionStatus,
    connectionTone,
    changingLevel,
    handleLevelChange,
    selectFile,
    toggleLevel,
    resetFilters,
    toggleStack,
    setFollowing,
    jumpToNextError,
    clearLogs,
    downloadCurrentLog,
    downloadSystemLogs,
    handleScroll,
    formatSize,
  }
}
