import { onScopeDispose, ref } from 'vue'
import type { Ref } from 'vue'

export interface AdminPagedResult<Row> {
  data?: Row[] | null
  dataCount?: number | null
}

export const useAdminPagedList = <Row>(fetch: () => Promise<AdminPagedResult<Row>>) => {
  const loading = ref(false)
  const initialLoading = ref(true)
  const pageData = ref<Row[]>([]) as Ref<Row[]>
  const total = ref(0)
  let requestId = 0

  onScopeDispose(() => {
    requestId += 1
  })

  const loadData = () => {
    const currentRequest = ++requestId
    loading.value = true
    return fetch()
      .then((res) => {
        if (currentRequest !== requestId) return
        pageData.value = res.data ?? []
        total.value = res.dataCount ?? 0
      })
      .finally(() => {
        if (currentRequest !== requestId) return
        loading.value = false
        initialLoading.value = false
      })
  }

  return { loading, initialLoading, pageData, total, loadData }
}
