import { onScopeDispose, ref } from 'vue'
import { isAxiosError } from 'axios'
import { getMonitorInfoReq, subscribeMonitorReq } from '~/api/admin/admin-monitor'
import { EventStreamProtocolError } from '~/http/event-stream'
import { useToast } from '~/composables/useToast'
import { getTokenChangeEvent } from '~/utils/auth'
import type { MonitorInfo, MonitorStreamErrorData, MonitorTransport } from '~/types/admin/monitor'

export default function useMonitorData() {
  const monitorData = ref<MonitorInfo | null>(null)
  const isLoading = ref(true)
  const isError = ref(false)
  const transport = ref<MonitorTransport>('stopped')
  const toast = useToast()
  let streamController: AbortController | null = null
  let httpController: AbortController | null = null
  let httpRequest: Promise<void> | null = null
  let watchdog: ReturnType<typeof setTimeout> | undefined
  let active = false
  let interval = 10
  let httpFallback = false
  let fatalError = false

  const failureDetails = (error: unknown) => ({
    message: error instanceof Error ? error.message : '监控请求失败',
    status: isAxiosError(error) ? error.response?.status : undefined,
    cause: error instanceof Error && error.cause instanceof Error ? error.cause.message : undefined,
  })

  const applyData = (incoming: MonitorInfo, snapshot: boolean) => {
    const previous = monitorData.value?.trend ?? []
    const lastTime = previous.at(-1)?.time ?? 0
    const trend = snapshot
      ? incoming.trend
      : [...previous, ...incoming.trend.filter((point) => point.time > lastTime)]
    const newest = trend.at(-1)?.time ?? 0
    monitorData.value = {
      ...incoming,
      trend: trend.filter((point) => point.time > newest - 10 * 60 * 1000).slice(-120),
    }
    isError.value = false
    isLoading.value = false
  }

  const loadMonitorData = () => {
    if (httpRequest) return httpRequest
    const controller = new AbortController()
    httpController = controller
    if (!monitorData.value) isLoading.value = true
    const request = getMonitorInfoReq(controller.signal)
      .then((response) => {
        if (!controller.signal.aborted) applyData(response.data as MonitorInfo, true)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        isError.value = true
        if (isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)) {
          fatalError = true
          transport.value = 'error'
          streamController?.abort()
        }
        console.error('[monitor] HTTP 更新失败', failureDetails(error))
      })
      .finally(() => {
        if (httpController === controller) {
          httpController = null
          httpRequest = null
          isLoading.value = false
        }
      })
    httpRequest = request
    return request
  }

  const disconnect = () => {
    clearTimeout(watchdog)
    streamController?.abort()
    streamController = null
  }

  const connect = () => {
    disconnect()
    const controller = new AbortController()
    streamController = controller
    transport.value = 'connecting'
    let timedOut = false
    const resetWatchdog = (milliseconds: number) => {
      clearTimeout(watchdog)
      watchdog = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, milliseconds)
    }
    resetWatchdog(5000)
    void subscribeMonitorReq(
      interval,
      monitorData.value === null,
      controller.signal,
      (event, data) => {
        if (streamController !== controller) return
        resetWatchdog(45000)
        if (event === 'heartbeat') return
        let incoming: unknown
        try {
          incoming = JSON.parse(data)
        } catch (cause) {
          throw new EventStreamProtocolError('监控事件 JSON 无效', { cause })
        }
        if (event === 'error') {
          const failure = incoming as MonitorStreamErrorData
          throw new EventStreamProtocolError(failure.message)
        }
        if (event !== 'snapshot' && event !== 'metrics') {
          throw new EventStreamProtocolError(`未知监控事件: ${event}`)
        }
        const result = incoming as MonitorInfo
        if (!result.system || !result.process || !result.network || !Array.isArray(result.trend)) {
          throw new EventStreamProtocolError('监控事件结构无效')
        }
        httpController?.abort()
        transport.value = 'sse'
        applyData(result, event === 'snapshot')
      }
    ).catch((error: unknown) => {
      if (streamController !== controller || (controller.signal.aborted && !timedOut)) return
      disconnect()
      const authError = isAxiosError(error) && [401, 403].includes(error.response?.status ?? 0)
      const businessError =
        isAxiosError(error) &&
        error.response &&
        ![404, 405, 502, 503, 504].includes(error.response.status)
      if (authError || businessError || error instanceof EventStreamProtocolError) {
        fatalError = true
        transport.value = 'error'
        isError.value = true
        isLoading.value = false
        toast.error(error instanceof Error ? error.message : '监控更新失败')
        console.error('[monitor] SSE 更新失败', failureDetails(error))
        return
      }
      transport.value = 'http'
      httpFallback = true
      console.warn('[monitor] SSE 连接不可用，使用页面节拍 HTTP 更新', failureDetails(error))
      void loadMonitorData()
    })
  }

  const stop = () => {
    active = false
    disconnect()
    httpController?.abort()
    httpController = null
    httpRequest = null
    transport.value = 'stopped'
  }

  const start = (refreshInterval: number) => {
    stop()
    active = true
    interval = refreshInterval
    if (fatalError) return
    if (httpFallback) transport.value = 'http'
    else connect()
  }

  const refresh = (manual = false) => {
    if (manual && fatalError) {
      fatalError = false
      httpFallback = true
      if (active) transport.value = 'http'
    }
    if (fatalError) return Promise.resolve()
    if (!manual && active && ['sse', 'connecting'].includes(transport.value)) {
      return Promise.resolve()
    }
    return loadMonitorData()
  }

  const onTokenChange = () => {
    stop()
    monitorData.value = null
    isError.value = true
    fatalError = true
  }
  window.addEventListener(getTokenChangeEvent(), onTokenChange)
  onScopeDispose(() => {
    stop()
    window.removeEventListener(getTokenChangeEvent(), onTokenChange)
  })

  return { monitorData, isLoading, isError, transport, refresh, start, stop }
}
