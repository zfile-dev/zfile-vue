import { ref, watch, type Ref } from 'vue'

import { getErrorMessage } from '~/utils/http-error'

export function useInviteRows<T>(
  selectedId: () => number | undefined,
  fetchRows: (id: number) => Promise<ApiResponse<T[]>>
) {
  const rows = ref<T[]>([]) as Ref<T[]>
  const loading = ref(false)
  const loadError = ref('')
  const attempt = ref(0)
  const retry = () => {
    if (!loading.value && loadError.value) attempt.value++
  }
  watch(
    [selectedId, attempt],
    async ([id], _, onCleanup) => {
      loadError.value = ''
      rows.value = []
      loading.value = id !== undefined
      if (id === undefined) return
      let current = true
      onCleanup(() => {
        current = false
      })
      try {
        const response = await fetchRows(id)
        if (current) rows.value = response.data
      } catch (error) {
        if (current) loadError.value = getErrorMessage(error, '邀请码明细读取失败')
      } finally {
        if (current) loading.value = false
      }
    },
    { flush: 'sync' }
  )
  return { rows, loading, loadError, retry }
}
