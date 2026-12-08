import axios from '~/http/request'
import type { LoginLogItem } from '~/types/admin/login-log'

type LogId = string | number

export type LoginLogMode = 'off' | 'all' | 'ignoreSuccessPwd' | 'ignoreAllPwd'

export const getLoginLogListReq = (data?: RequestData): Promise<ApiResponse<LoginLogItem[]>> => {
  return axios({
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

export const batchDeleteLoginLogByQueryReq = (data?: RequestData): Promise<ApiResponse<void>> => {
  return axios({
    url: '/api/admin/login/log/delete/batch/query',
    method: 'post',
    data,
  })
}
