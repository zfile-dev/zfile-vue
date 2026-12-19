interface ApiResponse<T = unknown> {
  code: string
  msg: string
  data: T
  dataCount?: number
  traceId?: string
}

type RequestData = object | string | number | boolean | null

interface PageResponse<T> extends ApiResponse<T[]> {
  dataCount: number
}
