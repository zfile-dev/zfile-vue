export interface PageParams {
  page: number
  limit: number
}

export type PageData<Row> = Pick<PageResponse<Row>, 'data' | 'dataCount'>
