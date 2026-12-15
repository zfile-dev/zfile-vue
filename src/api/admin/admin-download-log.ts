import axios, { requestPage } from '~/http/request'
import type { DownloadLogItem, DownloadStorageOption } from '~/types/admin/download-log'

type LogId = string | number

export const getDownloadLogListReq = (
  data?: RequestData
): Promise<PageResponse<DownloadLogItem>> => {
  return requestPage({
    url: '/api/admin/download/log/list',
    method: 'get',
    data,
  })
}

export const getDownloadLogStorageOptionsReq = (): Promise<
  ApiResponse<DownloadStorageOption[]>
> => {
  return axios({
    url: '/api/admin/download/log/storage-options',
    method: 'get',
  })
}

export const deleteDownloadLogReq = (id: LogId): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/download/log/delete/${id}`,
    method: 'delete',
  })
}

export const batchDeleteDownloadLogReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/download/log/delete/batch',
    method: 'post',
    data,
  })
}

export const batchDeleteDownloadLogReqByQueryReq = (
  data: object,
  confirmAll: boolean
): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/download/log/delete/batch/query',
    method: 'post',
    params: { confirmAll },
    data,
  })
}
