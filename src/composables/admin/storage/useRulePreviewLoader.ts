import type { Ref } from 'vue'
import type { RulePreviewResultBase } from '~/types/admin/rule-preview'
import { getErrorCode, getErrorMessage } from '~/utils/http-error'

interface RulePreviewLoaderOptions<T extends RulePreviewResultBase> {
  initial: () => T
  ready?: () => boolean
  fetch: (_path: string) => Promise<{ data: T }>
  onLoaded?: (_result: T) => void
  fallbackMessage?: string
}

export default function useRulePreviewLoader<T extends RulePreviewResultBase>(
  options: RulePreviewLoaderOptions<T>
) {
  const loading = ref(false)
  const loaded = ref(false)
  const loadFailed = ref(false)
  const loadError = ref('')
  const currentPath = ref('/')
  const result = ref(options.initial()) as Ref<T>
  let requestSequence = 0

  const invalidate = () => {
    requestSequence++
    loading.value = false
  }

  const reset = () => {
    invalidate()
    currentPath.value = '/'
    result.value = options.initial()
    loaded.value = false
  }

  async function load(path = currentPath.value) {
    if (options.ready && !options.ready()) return
    const sequence = ++requestSequence
    loading.value = true
    loadFailed.value = false
    loadError.value = ''
    try {
      const res = await options.fetch(path)
      if (sequence !== requestSequence) return
      result.value = res.data
      currentPath.value = res.data.path || '/'
      options.onLoaded?.(res.data)
    } catch (error) {
      if (sequence !== requestSequence) return
      loadFailed.value = true
      result.value = { ...result.value, items: [], current: null }
      const message = getErrorMessage(error)
      const code = getErrorCode(error)
      loadError.value = message
        ? `${message}${code ? `（${code}）` : ''}`
        : options.fallbackMessage || '加载预览失败'
    } finally {
      if (sequence === requestSequence) {
        loading.value = false
        loaded.value = true
      }
    }
  }

  return { loading, loaded, loadFailed, loadError, currentPath, result, load, invalidate, reset }
}
