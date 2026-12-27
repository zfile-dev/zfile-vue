import type { AxiosRequestConfig } from 'axios'
import axios from '~/http/request'
import { requestWithEncryptedPasswords } from '~/utils/password-transfer-crypto'
import type {
  CheckLoginResult,
  LoginResult,
  LoginVerifyImgResult,
  LoginVerifyState,
  PasswordResetConfigResult,
  SessionConfigResult,
  UserEmailResult,
} from '~/types/auth'

export const loginReq = async (
  data?: RequestData,
  entry?: string
): Promise<ApiResponse<LoginResult>> => {
  const url = entry ? `/user/login/${entry}` : '/user/login'
  return requestWithEncryptedPasswords(
    {
      url,
      method: 'post',
      data,
    },
    ['password']
  ) as Promise<ApiResponse<LoginResult>>
}

export const getEmailLoginConfigReq = (entry: string): Promise<ApiResponse<boolean>> =>
  axios({ url: '/user/login/email/config', method: 'get', data: { entry } })

export const sendLoginEmailCodeReq = (email: string, entry: string): Promise<ApiResponse<void>> =>
  axios({
    url: '/user/login/email/code',
    method: 'post',
    data: { email },
    params: { entry },
    config: { showDefaultMsg: false },
  })

export const emailLoginReq = (
  data: {
    username: string
    code: string
    twoFactorCode: string
    captchaCode: string
    captchaUUID: string
    turnstileToken: string
    sessionExpireMinutes: number | null
  },
  entry: string
): Promise<ApiResponse<LoginResult>> =>
  axios({ url: '/user/login/email/confirm', method: 'post', data, params: { entry } })

export const validateLoginEntryReq = (entry?: string): Promise<ApiResponse<void>> => {
  const params = entry ? { entry } : {}
  return axios({
    url: '/user/login/entry/validate',
    method: 'get',
    data: params,
  })
}

export const loginVerifyModeReq = (username?: string): Promise<ApiResponse<LoginVerifyState>> => {
  return axios({
    url: '/user/login/verify-mode',
    method: 'get',
    data: {
      username,
    },
  })
}

export const loginVerifyImgReq = (): Promise<ApiResponse<LoginVerifyImgResult>> => {
  return axios({
    url: '/user/login/captcha',
    method: 'get',
  })
}

export const getSessionConfigReq = (): Promise<ApiResponse<SessionConfigResult>> => {
  return axios({
    url: '/user/login/session-config',
    method: 'get',
  })
}

export const logoutReq = (): Promise<ApiResponse<void>> => {
  return axios({
    url: '/user/logout',
    method: 'post',
  })
}

export const checkLoginReq = (
  config?: Pick<AxiosRequestConfig, 'showDefaultMsg' | 'timeout'>
): Promise<ApiResponse<CheckLoginResult>> => {
  return axios({
    url: '/user/login/check',
    method: 'get',
    config,
  })
}

export const updatePwdReq = async (data?: RequestData): Promise<ApiResponse<void>> => {
  return requestWithEncryptedPasswords(
    {
      url: '/user/updatePwd',
      method: 'post',
      data,
    },
    ['oldPassword', 'newPassword', 'confirmPassword']
  ) as Promise<ApiResponse<void>>
}

export const getCurrentUserEmailReq = (): Promise<ApiResponse<UserEmailResult>> =>
  axios({ url: '/user/email', method: 'get' })

export const sendBindEmailCodeReq = (email: string): Promise<ApiResponse<void>> =>
  axios({ url: '/user/email/code', method: 'post', data: { email } })

export const bindEmailReq = (data: {
  email: string
  code: string
  currentPassword?: string
}): Promise<ApiResponse<void>> =>
  requestWithEncryptedPasswords({ url: '/user/email/bind', method: 'post', data }, [
    'currentPassword',
  ]) as Promise<ApiResponse<void>>

export const unbindEmailReq = (data: {
  email: string
  currentPassword?: string
}): Promise<ApiResponse<void>> =>
  requestWithEncryptedPasswords({ url: '/user/email/unbind', method: 'post', data }, [
    'currentPassword',
  ]) as Promise<ApiResponse<void>>

export const requestPasswordResetCodeReq = (data: {
  identifier: string
  entry?: string
}): Promise<ApiResponse<void>> => axios({ url: '/user/password-reset/code', method: 'post', data })

export const getPasswordResetConfigReq = (
  entry = ''
): Promise<ApiResponse<PasswordResetConfigResult>> =>
  axios({
    url: '/user/password-reset/config',
    method: 'get',
    data: entry ? { entry } : {},
  })

export const confirmPasswordResetReq = (data: {
  identifier: string
  code: string
  password: string
  confirmPassword: string
  entry?: string
}): Promise<ApiResponse<void>> =>
  requestWithEncryptedPasswords({ url: '/user/password-reset/confirm', method: 'post', data }, [
    'password',
    'confirmPassword',
  ]) as Promise<ApiResponse<void>>
