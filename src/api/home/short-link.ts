import axios, { requestPage } from '~/http/request'
import type { ShortLinkItem } from '~/types/short-link'

type LinkId = string | number

export const getUserShortLinkListReq = (
  params: RequestData = {}
): Promise<PageResponse<ShortLinkItem>> => {
  return requestPage({
    url: '/api/short-link/list',
    method: 'GET',
    data: params,
  })
}

export const deleteUserShortLinkReq = (id: LinkId): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/short-link/${id}`,
    method: 'DELETE',
  })
}

export const deleteExpiredUserShortLinksReq = (): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/short-link/expired',
    method: 'DELETE',
  })
}
