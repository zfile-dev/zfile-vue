import type { PageData, PageParams } from '~/types/pagination'

export async function loadPage<Row>(
  fetchPage: () => Promise<PageData<Row>>,
  pagination: PageParams | undefined,
  isCurrent: () => boolean
): Promise<PageData<Row>> {
  const result = await fetchPage()
  if (!pagination || !isCurrent() || result.data.length > 0 || pagination.page <= 1) return result

  // 删除后可能跨过多页。仅补查一次，避免数据持续变化时反复请求。
  const lastPage = Math.max(1, Math.ceil(result.dataCount / pagination.limit))
  if (lastPage >= pagination.page) return result
  pagination.page = lastPage
  return result.dataCount > 0 ? fetchPage() : result
}
