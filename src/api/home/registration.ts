import axios from '~/http/request'
import { requestWithEncryptedPasswords } from '~/utils/password-transfer-crypto'
import type { RegistrationConfigVO } from '~/api/admin/admin-registration'

export const loadPublicRegistrationConfigReq = (
  entry = ''
): Promise<ApiResponse<RegistrationConfigVO>> =>
  axios({
    url: '/api/register/config',
    method: 'get',
    data: entry ? { entry } : {},
  })

export interface RegistrationCaptchaVO {
  imgBase64: string
  uuid: string
}

export const loadRegistrationCaptchaReq = (
  entry = ''
): Promise<ApiResponse<RegistrationCaptchaVO>> =>
  axios({
    url: '/api/register/captcha',
    method: 'get',
    data: entry ? { entry } : {},
  })

export const sendRegistrationEmailCodeReq = (data: {
  email: string
  entry?: string
  captchaCode?: string
  captchaUUID?: string
  turnstileToken?: string
}): Promise<ApiResponse<void>> =>
  axios({
    url: '/api/register/email-code',
    method: 'post',
    data,
  })

export interface RootDirectoryFailureVO {
  storageId: number
  storageName: string | null
}

export interface RegisterUserResultVO {
  userId: number
  username: string
  rootDirectoryFailures: RootDirectoryFailureVO[] | null
}

export const registerUserReq = (
  data: Record<string, unknown>
): Promise<ApiResponse<RegisterUserResultVO>> =>
  requestWithEncryptedPasswords({ url: '/api/register', method: 'post', data }, [
    'password',
    'confirmPassword',
  ]) as Promise<ApiResponse<RegisterUserResultVO>>
