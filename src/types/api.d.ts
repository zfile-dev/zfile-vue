interface ApiResponse<T = unknown> {
  code: string
  msg: string
  data: T
  dataCount?: number
  traceId?: string
}

type RequestData = object | string | number | boolean | null

interface PaginatedData<T> {
  records: T[]
  totalCount: number
  totalPage: number
}
