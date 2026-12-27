import axios from '~/http/request'
import type {
  TwoFactorSetupResult,
  TwoFactorStatus,
  TwoFactorVerifyPayload,
} from '~/types/two-factor'

export const get2FAStatusReq = (): Promise<ApiResponse<TwoFactorStatus>> => {
  return axios({
    url: '/user/2fa/status',
    method: 'get',
  })
}

export const setup2FAReq = (): Promise<ApiResponse<TwoFactorSetupResult>> => {
  return axios({
    url: '/user/2fa/setup',
    config: { showDefaultMsg: false },
    method: 'get',
  })
}

export const verify2FAReq = (data: TwoFactorVerifyPayload): Promise<ApiResponse<void>> => {
  return axios({
    url: '/user/2fa/verify',
    config: { showDefaultMsg: false },
    method: 'post',
    data,
  })
}

// 关闭 2FA 会保留已有密钥。
export const toggle2FAReq = (enabled: boolean): Promise<ApiResponse<void>> => {
  return axios({
    url: '/user/2fa/toggle',
    method: 'post',
    params: { enabled },
  })
}

export const delete2FAReq = (): Promise<ApiResponse<void>> => {
  return axios({
    url: '/user/2fa/delete',
    method: 'post',
  })
}

export const get2FASystemEnabledReq = (): Promise<ApiResponse<boolean>> => {
  return axios({
    url: '/user/2fa/system-enabled',
    method: 'get',
  })
}
