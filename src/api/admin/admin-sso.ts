import axios from '~/http/request'
import type { SsoConfigItem } from '~/composables/admin/sso/types'
import type { OidcDiscoveryResult } from '~/types/admin/sso'

export const loginOptionsReq = (): Promise<
  ApiResponse<Pick<SsoConfigItem, 'id' | 'name' | 'enabled'>[]>
> => axios({ url: '/api/admin/sso/login-options', method: 'get' })

export const listReq = (): Promise<ApiResponse<SsoConfigItem[]>> => {
  return axios({
    url: '/api/admin/sso/providers',
    method: 'get',
  })
}

export const saveOrUpdateReq = (data?: RequestData): Promise<ApiResponse<SsoConfigItem>> => {
  return axios({
    url: '/api/admin/sso/provider',
    method: 'post',
    data,
  })
}

export const deleteReq = (id: number | string): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/sso/provider/${id}`,
    method: 'delete',
  })
}

export const checkProviderDuplicateReq = (data?: RequestData): Promise<ApiResponse<boolean>> => {
  return axios({
    url: '/api/admin/sso/provider/checkDuplicate',
    method: 'get',
    data,
  })
}

export const getWellKnownEndpointReq = (url: string): Promise<ApiResponse<OidcDiscoveryResult>> => {
  return axios({
    url: '/api/admin/sso/discovery',
    method: 'get',
    data: { url },
    config: {
      showDefaultMsg: false,
    },
  })
}

export const updateOrderReq = (ids: number[]): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/sso/providers/order',
    method: 'post',
    data: { ids },
    config: {
      showDefaultMsg: false,
    },
  })
}

export const startSsoTestReq = (id: number): Promise<ApiResponse<string>> => {
  return axios({ url: `/api/admin/sso/provider/${id}/test`, method: 'get' })
}

export const exchangeSsoTestReq = (code: string): Promise<ApiResponse<Record<string, unknown>>> => {
  return axios({ url: '/api/admin/sso/test/exchange', method: 'post', data: { code } })
}
