import axios, { requestPage } from '~/http/request'
import type { AxiosResponse } from 'axios'
import type { ShareLinkInfo, SharePermission } from '~/types/share'

export const getAdminShareListReq = (
  params: RequestData = {}
): Promise<PageResponse<ShareLinkInfo>> => {
  return requestPage({
    url: '/api/admin/share/list',
    method: 'get',
    data: params,
  })
}

export const batchDeleteAdminShareReq = (data: RequestData = {}): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/share/delete/batch',
    method: 'post',
    data,
  })
}

export const exportAdminShareListReq = (data: RequestData = {}): Promise<AxiosResponse<Blob>> => {
  return axios({
    url: '/api/admin/share/export',
    method: 'get',
    data,
    config: {
      responseType: 'blob',
      showDefaultMsg: false,
      responseIntercept: false,
    },
  })
}

export const deleteAllExpiredSharesReq = (): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/admin/share/expired',
    method: 'DELETE',
  })
}

export const deleteAllSharesReq = (): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/admin/share/all',
    method: 'DELETE',
  })
}

export const updateAdminShareIgnoreFolderPasswordReq = (
  shareKey: string,
  data: RequestData
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/share/${encodeURIComponent(shareKey)}/ignore-folder-password`,
    method: 'PATCH',
    data,
  })
}

export const updateAdminSharePermissionReq = (
  shareKey: string,
  data: SharePermission
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/share/${encodeURIComponent(shareKey)}/permission`,
    method: 'PUT',
    data,
  })
}

export const batchUpdateAdminSharePermissionReq = (data: {
  shareKeys: string[]
  permission: SharePermission
}): Promise<ApiResponse<number>> => {
  return axios({
    url: '/api/admin/share/permission/batch',
    method: 'PUT',
    data,
  })
}
