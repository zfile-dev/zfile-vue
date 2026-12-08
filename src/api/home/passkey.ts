import axios from '~/http/request'

interface PasskeyLoginConfigParams {
  entry?: string
}

interface PasskeyLoginStartParams {
  entry?: string
  username?: string
}

interface PasskeyLoginConfig {
  enable?: boolean
  autoLogin?: boolean
}

export interface PasskeyCredentialItem {
  credentialId: string
  deviceName: string
  createdAt?: string
  lastUsedAt?: string
  [key: string]: unknown
}

export interface PasskeyStartOptions extends Record<string, unknown> {
  challenge: string
  rpId?: string
}

interface PasskeyLoginFinishPayload {
  challenge: string
  credentialJson: string
  sessionExpireMinutes?: number | null
}

interface PasskeyRegisterFinishPayload {
  challenge: string
  credentialJson: string
  deviceName: string
}

interface PasskeyLoginResult {
  token: string
  admin: boolean
  adminLoginRedirect?: string
  [key: string]: unknown
}

export const getPasskeyLoginConfigReq = (
  params: PasskeyLoginConfigParams = {}
): Promise<ApiResponse<PasskeyLoginConfig>> => {
  return axios({
    url: '/user/login/passkey/config',
    method: 'get',
    data: { entry: params.entry },
    config: {
      showDefaultMsg: false,
    },
  })
}

export const startPasskeyLoginReq = (
  params: PasskeyLoginStartParams = {}
): Promise<ApiResponse<PasskeyStartOptions>> => {
  const data: PasskeyLoginStartParams = { entry: params.entry }
  if (params.username) {
    data.username = params.username
  }
  return axios({
    url: '/user/login/passkey/start',
    method: 'get',
    data,
    config: {
      showDefaultMsg: false,
    },
  })
}

export const finishPasskeyLoginReq = (
  entry: string,
  data: PasskeyLoginFinishPayload
): Promise<ApiResponse<PasskeyLoginResult>> => {
  return axios({
    url: '/user/login/passkey/finish',
    method: 'post',
    data,
    config: {
      params: { entry },
      showDefaultMsg: false,
    },
  })
}

export const getPasskeyEnabledReq = (): Promise<ApiResponse<boolean>> => {
  return axios({
    url: '/user/passkey/enabled',
    method: 'get',
    config: {
      showDefaultMsg: false,
    },
  })
}

export const startPasskeyRegisterReq = (): Promise<ApiResponse<PasskeyStartOptions>> => {
  return axios({
    url: '/user/passkey/register/start',
    method: 'get',
  })
}

export const finishPasskeyRegisterReq = (
  data: PasskeyRegisterFinishPayload
): Promise<ApiResponse<void>> => {
  return axios({
    url: '/user/passkey/register/finish',
    method: 'post',
    data,
  })
}

export const listPasskeysReq = (
  showDefaultMsg = true
): Promise<ApiResponse<PasskeyCredentialItem[]>> => {
  return axios({
    url: '/user/passkey/list',
    method: 'get',
    config: {
      showDefaultMsg,
    },
  })
}

export const deletePasskeyReq = (credentialId: string): Promise<ApiResponse<void>> => {
  return axios({
    url: `/user/passkey/${encodeURIComponent(credentialId)}`,
    method: 'delete',
  })
}
