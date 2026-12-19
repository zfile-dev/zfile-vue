import { computed, onScopeDispose, ref } from 'vue'
import type { Ref } from 'vue'
import { getErrorMessage } from '~/utils/http-error'
import { loadPage } from '~/utils/pagination'
import type { PageData, PageParams } from '~/types/pagination'

export const useAdminPagedList = <Row>(
  fetch: () => Promise<PageData<Row>>,
  pagination?: PageParams
) => {
  const loading = ref(false)
  const initialLoading = ref(true)
  const pageData = ref<Row[]>([]) as Ref<Row[]>
  const total = ref(0)
  const loadError = ref('')
  let requestId = 0

  onScopeDispose(() => {
    requestId += 1
  })

  const loadData = () => {
    const currentRequest = ++requestId
    loading.value = true
    return loadPage(fetch, pagination, () => currentRequest === requestId)
      .then((res) => {
        if (currentRequest !== requestId) return
        loadError.value = ''
        pageData.value = res.data
        total.value = res.dataCount
      })
      .catch((error) => {
        if (currentRequest === requestId) loadError.value = getErrorMessage(error, '列表请求失败')
        throw error
      })
      .finally(() => {
        if (currentRequest !== requestId) return
        loading.value = false
        initialLoading.value = false
      })
  }

  const showList = computed(
    () => !initialLoading.value && (!loadError.value || pageData.value.length > 0)
  )
  // 页面通过 loadError 展示错误，直接调用 loadData 的流程仍然可以处理原始异常。
  const reload = () => loadData().catch(() => undefined)
  return { loading, initialLoading, pageData, total, loadData, loadError, showList, reload }
}
