import {
  cancelSystemDiagnosticReq,
  getSystemDiagnosticProgressReq,
  retrySystemDiagnosticReq,
  startSystemDiagnosticReq,
  type SystemDiagnosticResult,
} from '~/api/admin/admin-diagnostic'
import { getErrorMessage } from '~/utils/http-error'

interface DiagnosticResponse {
  data: SystemDiagnosticResult
}

/** 轮询间隔需短于诊断任务的客户端租约。 */
const POLL_INTERVAL = 600

const TICK_INTERVAL = 100

const RESUMABLE_WINDOW = 5 * 60 * 1000

export default function useSystemDiagnostic() {
  const result = ref<SystemDiagnosticResult | null>(null)
  const error = ref('')
  const starting = ref(false)
  const stopping = ref(false)
  const retrying = ref(false)
  const elapsedMs = ref(0)

  let runId = 0
  let pollTimer: ReturnType<typeof setTimeout> | null = null
  let tickTimer: ReturnType<typeof setInterval> | null = null
  // 最近一次快照到达时的本地时刻，用于只靠本地时钟差值推进计时，避免前后端时钟不一致导致耗时跳变
  let elapsedAnchor = 0

  const running = computed(() => result.value?.taskStatus === 'RUNNING')

  const clearTimers = () => {
    if (pollTimer) {
      clearTimeout(pollTimer)
      pollTimer = null
    }
    if (tickTimer) {
      clearInterval(tickTimer)
      tickTimer = null
    }
  }

  const currentElapsed = (snapshot: SystemDiagnosticResult) =>
    snapshot.taskStatus === 'RUNNING'
      ? snapshot.elapsedMillis + (Date.now() - elapsedAnchor)
      : snapshot.elapsedMillis

  const syncElapsed = () => {
    if (result.value) elapsedMs.value = currentElapsed(result.value)
  }

  const applySnapshot = (snapshot: SystemDiagnosticResult) => {
    result.value = snapshot
    elapsedAnchor = Date.now()
    syncElapsed()
    if (snapshot.taskStatus !== 'RUNNING') clearTimers()
  }

  const poll = (currentRunId: number, taskId: string) => {
    getSystemDiagnosticProgressReq(taskId)
      .then((response: DiagnosticResponse) => {
        if (currentRunId !== runId) return
        applySnapshot(response.data)
        if (response.data.taskStatus === 'RUNNING') {
          pollTimer = setTimeout(() => poll(currentRunId, taskId), POLL_INTERVAL)
        }
      })
      .catch((requestError: unknown) => {
        if (currentRunId !== runId) return
        clearTimers()
        error.value = getErrorMessage(requestError, '获取诊断进度失败，请重新诊断')
        result.value = null
      })
  }

  const start = async () => {
    if (starting.value) return
    runId += 1
    const currentRunId = runId
    clearTimers()
    starting.value = true
    error.value = ''
    result.value = null
    elapsedMs.value = 0

    try {
      const response = (await startSystemDiagnosticReq(
        window.location.origin
      )) as DiagnosticResponse
      if (currentRunId !== runId) return
      applySnapshot(response.data)
      if (response.data.taskStatus === 'RUNNING') {
        tickTimer = setInterval(syncElapsed, TICK_INTERVAL)
        pollTimer = setTimeout(() => poll(currentRunId, response.data.taskId), POLL_INTERVAL)
      }
    } catch (requestError: unknown) {
      if (currentRunId !== runId) return
      error.value = getErrorMessage(requestError, '请求失败，请稍后重试')
    } finally {
      // 须无条件复位，避免请求在途关闭弹窗后永久锁死 starting
      starting.value = false
    }
  }

  const stop = async () => {
    const taskId = result.value?.taskId
    if (!taskId || !running.value) return
    runId += 1
    clearTimers()
    stopping.value = true

    const currentRunId = runId
    try {
      const response = (await cancelSystemDiagnosticReq(taskId)) as DiagnosticResponse
      if (currentRunId !== runId) return
      applySnapshot(response.data)
    } catch {
      // 客户端租约到期后服务端会自行停止任务，这里无需向管理员暴露停止失败
    } finally {
      stopping.value = false
    }
  }

  const retry = async (keys: string[]) => {
    const taskId = result.value?.taskId
    if (!taskId || !keys.length || running.value || retrying.value) return
    runId += 1
    const currentRunId = runId
    clearTimers()
    retrying.value = true

    try {
      const response = (await retrySystemDiagnosticReq(taskId, keys)) as DiagnosticResponse
      if (currentRunId !== runId) return
      applySnapshot(response.data)
      if (response.data.taskStatus === 'RUNNING') {
        tickTimer = setInterval(syncElapsed, TICK_INTERVAL)
        pollTimer = setTimeout(() => poll(currentRunId, taskId), POLL_INTERVAL)
      }
    } catch (requestError: unknown) {
      if (currentRunId !== runId) return
      // 保留已有结论：重试失败（多为任务已过期）不该让管理员丢掉整轮诊断结果
      useToast().error(getErrorMessage(requestError, '重试失败，请重新诊断'))
    } finally {
      retrying.value = false
    }
  }

  /** 关闭弹窗只暂停轮询，重新打开时仍可接管任务。 */
  const pause = () => {
    runId += 1
    clearTimers()
  }

  const resume = () => {
    const snapshot = result.value
    if (!snapshot || snapshot.taskStatus !== 'RUNNING') return false
    if (currentElapsed(snapshot) > RESUMABLE_WINDOW) return false
    runId += 1
    clearTimers()
    tickTimer = setInterval(syncElapsed, TICK_INTERVAL)
    poll(runId, snapshot.taskId)
    return true
  }

  onBeforeUnmount(pause)

  return {
    result,
    error,
    starting,
    stopping,
    retrying,
    elapsedMs,
    running,
    start,
    stop,
    retry,
    pause,
    resume,
  }
}
