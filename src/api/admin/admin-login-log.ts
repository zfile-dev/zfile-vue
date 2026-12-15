import axios, { requestPage } from '~/http/request'
import type { LoginLogItem } from '~/types/admin/login-log'

type LogId = string | number

export type LoginLogMode = 'off' | 'all' | 'ignoreSuccessPwd' | 'ignoreAllPwd'

export const getLoginLogListReq = (data?: RequestData): Promise<PageResponse<LoginLogItem>> => {
  return requestPage({
    url: '/api/admin/login/log/list',
    method: 'get',
    data,
  })
}

export const getLoginLogConfigReq = (): Promise<ApiResponse<{ loginLogMode: LoginLogMode }>> => {
  return axios({
    url: '/api/admin/login/log/config',
    method: 'get',
  })
}

export const updateLoginLogConfigReq = (loginLogMode: LoginLogMode): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/login/log/config',
    method: 'put',
    data: { loginLogMode },
  })
}

export const deleteLoginLogReq = (id: LogId): Promise<ApiResponse<void>> => {
  return axios({
    url: `/api/admin/login/log/delete/${id}`,
    method: 'delete',
  })
}

export const batchDeleteLoginLogReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/login/log/delete/batch',
    method: 'post',
    data,
  })
}

export const batchDeleteLoginLogByQueryReq = (
  data: object,
  confirmAll: boolean
): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/login/log/delete/batch/query',
    method: 'post',
    params: { confirmAll },
    data,
  })
}
