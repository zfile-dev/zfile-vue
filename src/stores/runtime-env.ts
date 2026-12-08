import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CriticalPathItem, RuntimeEnv } from '~/api/admin/admin-system'
import { getRuntimeEnvReq } from '~/api/admin/admin-system'

const useRuntimeEnvStore = defineStore('runtime-env', () => {
  const env = ref<RuntimeEnv | null>(null)
  const loading = ref(false)
  const loaded = ref(false)
  const error = ref<string | null>(null)
  let inflight: Promise<RuntimeEnv | null> | null = null

  /** 刷新失败时保留上次成功结果，首次失败则保持未知。 */
  const fetch = async (): Promise<RuntimeEnv | null> => {
    if (inflight) {
      return inflight
    }

    loading.value = true
    inflight = (async () => {
      try {
        const response: any = await getRuntimeEnvReq()
        const data = (response?.data ?? null) as RuntimeEnv | null
        if (!data) {
          throw new Error('运行环境检测接口未返回数据')
        }
        env.value = data
        error.value = null
        loaded.value = true
        return data
      } catch (cause) {
        console.error('获取运行时环境检测失败:', cause)
        error.value = cause instanceof Error ? cause.message : '运行环境检测失败'
        loaded.value = env.value !== null
        return null
      } finally {
        loading.value = false
        inflight = null
      }
    })()
    return inflight
  }

  const ensureLoaded = async (): Promise<RuntimeEnv | null> => {
    if (loaded.value && env.value) {
      return env.value
    }
    return fetch()
  }

  const criticalPaths = computed<CriticalPathItem[]>(() => env.value?.criticalPaths ?? [])

  /** 匿名卷也视为未持久化，因为重建容器后可能使用新的卷。 */
  const hasHighSeverityRisk = computed(() => {
    return criticalPaths.value.some(
      (item) =>
        item.severity === 'HIGH' && (item.status === 'UNMOUNTED' || item.status === 'ANON_VOLUME')
    )
  })

  const dbCriticalPath = computed<CriticalPathItem | undefined>(() => {
    return criticalPaths.value.find((item) => item.key === 'db')
  })

  return {
    env,
    loading,
    loaded,
    error,
    criticalPaths,
    hasHighSeverityRisk,
    dbCriticalPath,
    fetch,
    ensureLoaded,
  }
})

export default useRuntimeEnvStore
