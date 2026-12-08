import axios from '~/http/request'
import { requestWithEncryptedPasswords } from '~/utils/password-transfer-crypto'
import type { PasskeyStartOptions } from '~/api/home/passkey'
import type { UserSsoBinding } from '~/types/admin/user'

type BindingId = string | number

export const listSsoBindingsReq = (): Promise<ApiResponse<UserSsoBinding[]>> => {
  return axios({
    url: '/user/sso/bindings',
    method: 'get',
  })
}

export const startSsoBindingReq = (
  provider: string,
  data: RequestData
): Promise<ApiResponse<string>> => {
  return requestWithEncryptedPasswords(
    {
      url: `/user/sso/bind/${encodeURIComponent(provider)}/start`,
      method: 'post',
      data,
      config: {
        showDefaultMsg: false,
      },
    },
    ['password']
  ) as Promise<ApiResponse<string>>
}

export const unbindSsoBindingReq = (
  bindingId: BindingId,
  data: RequestData
): Promise<ApiResponse<void>> => {
  return requestWithEncryptedPasswords(
    {
      url: `/user/sso/bindings/${bindingId}`,
      method: 'delete',
      data,
      deleteDataInBody: true,
      config: {
        showDefaultMsg: false,
      },
    },
    ['password']
  ) as Promise<ApiResponse<void>>
}

export const startSsoPasskeyStepUpReq = (): Promise<ApiResponse<PasskeyStartOptions>> => {
  return axios({
    url: '/user/sso/passkey/start',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export const startSsoBindingWithPasskeyReq = (
  provider: string,
  data: RequestData
): Promise<ApiResponse<string>> => {
  return axios({
    url: `/user/sso/bind/${encodeURIComponent(provider)}/passkey`,
    method: 'post',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}

export const unbindSsoBindingWithPasskeyReq = (
  bindingId: BindingId,
  data: RequestData
): Promise<ApiResponse<void>> => {
  return axios({
    url: `/user/sso/bindings/${bindingId}/passkey`,
    method: 'delete',
    data,
    deleteDataInBody: true,
    config: {
      showDefaultMsg: false,
    },
  })
}
