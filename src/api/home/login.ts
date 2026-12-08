import axios from '~/http/request'
import { requestWithEncryptedPasswords } from '~/utils/password-transfer-crypto'
import type { PasskeyStartOptions } from '~/api/home/passkey'
import type { SsoExchangeResult, SsoLoginItem } from '~/types/auth'

export const loadSsoLoginListReq = (): Promise<ApiResponse<SsoLoginItem[]>> => {
  return axios({
    url: `/api/sso/list`,
    method: 'get',
  })
}

export const exchangeSsoLoginCodeReq = (code: string): Promise<ApiResponse<SsoExchangeResult>> => {
  return axios({
    url: `/sso/login/exchange`,
    method: 'post',
    params: {
      code,
    },
    config: {
      showDefaultMsg: false,
    },
  })
}

export const confirmSsoBindingReq = (
  data: RequestData
): Promise<ApiResponse<SsoExchangeResult>> => {
  return requestWithEncryptedPasswords(
    {
      url: '/sso/binding/confirm',
      method: 'post',
      data,
      config: {
        showDefaultMsg: false,
      },
    },
    ['loginRequest.password']
  ) as Promise<ApiResponse<SsoExchangeResult>>
}

export const startSsoPasskeyBindingReq = (
  bindingToken: string
): Promise<ApiResponse<PasskeyStartOptions>> => {
  return axios({
    url: '/sso/binding/passkey/start',
    method: 'post',
    data: {
      bindingToken,
    },
    config: {
      showDefaultMsg: false,
    },
  })
}

export const confirmSsoPasskeyBindingReq = (
  data: RequestData
): Promise<ApiResponse<SsoExchangeResult>> => {
  return axios({
    url: '/sso/binding/passkey/confirm',
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}

export const verifySsoSecondFactorReq = (
  data: RequestData
): Promise<ApiResponse<SsoExchangeResult>> => {
  return axios({
    url: '/sso/login/second-factor',
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}
