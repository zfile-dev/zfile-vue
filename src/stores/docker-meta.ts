import { ref } from 'vue'
import { defineStore } from 'pinia'
import type { DockerMetadata } from '~/api/admin/admin-monitor'
import { getDockerMetaReq } from '~/api/admin/admin-monitor'

const FALLBACK_META: DockerMetadata = {
  available: false,
  mounts: [],
}

const useDockerMetaStore = defineStore('docker-meta', () => {
  const meta = ref<DockerMetadata | null>(null)
  const loading = ref(false)
  const loaded = ref(false)
  let inflight: Promise<DockerMetadata> | null = null

  /** 拉取失败时返回兜底元数据。 */
  const fetch = (): Promise<DockerMetadata> => {
    if (inflight) {
      return inflight
    }
    loading.value = true
    inflight = (async () => {
      try {
        const response: any = await getDockerMetaReq()
        const data = (response?.data ?? null) as DockerMetadata | null
        meta.value = data ?? FALLBACK_META
      } catch (error) {
        console.error('获取 Docker 容器元数据失败:', error)
        meta.value = FALLBACK_META
      } finally {
        loaded.value = true
        loading.value = false
        inflight = null
      }
      return meta.value ?? FALLBACK_META
    })()
    return inflight
  }

  const ensureLoaded = (): Promise<DockerMetadata> => {
    if (loaded.value && meta.value) {
      return Promise.resolve(meta.value)
    }
    return fetch()
  }

  return {
    meta,
    loading,
    loaded,
    fetch,
    ensureLoaded,
  }
})

export default useDockerMetaStore
