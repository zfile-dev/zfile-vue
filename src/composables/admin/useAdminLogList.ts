import { computed, ref, shallowRef } from 'vue'
import { useAdminPagedList } from '~/composables/admin/useAdminPagedList'
import type { PageData, PageParams } from '~/types/pagination'

export const useAdminLogList = <Row>(
  fetch: (params: object) => Promise<PageData<Row>>,
  pagination: PageParams,
  getQuery: () => object,
  hasFilters: () => boolean
) => {
  const keywordPending = ref(false)
  const requested = shallowRef<{ params: object; all: boolean }>()
  const list = useAdminPagedList(() => {
    // 查询只含 JSON 值。冻结本次请求的条件，避免表单中的数组随后被原地修改。
    const params: object = JSON.parse(JSON.stringify(getQuery()))
    requested.value = { params, all: !hasFilters() }
    return fetch(params)
  }, pagination)

  const deleteTarget = computed(() => {
    const query = requested.value
    if (
      !query ||
      keywordPending.value ||
      list.loading.value ||
      list.loadError.value ||
      !list.total.value
    )
      return null
    if (JSON.stringify(query.params) !== JSON.stringify(getQuery())) return null
    return { ...query, total: list.total.value }
  })

  return { ...list, keywordPending, deleteTarget }
}
