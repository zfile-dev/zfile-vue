import axios from '~/http/request'
import type { OnlyOfficeConfig } from '~/types/only-office'

export const getOnlyOfficeConfigTokenReq = (
  data?: RequestData
): Promise<ApiResponse<OnlyOfficeConfig>> => {
  return axios({
    url: '/onlyOffice/config/token',
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}

export const getShareOnlyOfficeConfigTokenReq = (
  data?: RequestData
): Promise<ApiResponse<OnlyOfficeConfig>> => {
  return axios({
    url: '/api/share/onlyOffice/config/token',
    method: 'post',
    data,
    config: { showDefaultMsg: false },
  })
}
