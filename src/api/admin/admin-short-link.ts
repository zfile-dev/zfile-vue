import type { AxiosResponse } from 'axios'
import axios, { requestPage } from '~/http/request'
import type { ShortLinkItem } from '~/types/short-link'

type LinkId = string | number

export const getShortLinkListReq = (data?: RequestData): Promise<PageResponse<ShortLinkItem>> => {
  return requestPage({
    url: '/api/admin/link/list',
    method: 'get',
    data,
  })
}

export const deleteShortLinkReq = (id: LinkId): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/link/delete/${id}`,
    method: 'delete',
  })
}

export const batchDeleteShortLinkReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/link/delete/batch',
    method: 'post',
    data,
  })
}

export const deleteExpireLinkReq = (): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/admin/link/deleteExpireLink',
    method: 'delete',
  })
}

export const exportShortLinkListReq = (data?: RequestData): Promise<AxiosResponse<Blob>> => {
  return axios({
    url: '/api/admin/link/export',
    method: 'get',
    data,
    config: {
      responseType: 'blob',
      showDefaultMsg: false,
      responseIntercept: false,
    },
  })
}
