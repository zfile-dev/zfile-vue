import { requestWithEncryptedPasswords } from '~/utils/password-transfer-crypto'
import axios from '~/http/request'

export interface MailConfigVO {
  host: string
  port: number
  username: string
  password?: string
  clearPassword?: boolean
  passwordConfigured: boolean
  fromAddress: string
  fromName: string
  securityMode: 'NONE' | 'STARTTLS' | 'SSL_TLS'
  connectionTimeoutMs: number
  readTimeoutMs: number
  writeTimeoutMs: number
  configured: boolean
  registrationEnabled?: boolean
  registrationEmailVerificationEnabled: boolean
  emailLoginEnabled: boolean
  passwordResetEnabled: boolean
}

export interface MailTemplateVO {
  type: MailTemplateType
  subject: string
  htmlContent: string
  textContent: string
}

export type MailTemplateType =
  | 'REGISTER_CODE'
  | 'EMAIL_BIND_CODE'
  | 'PASSWORD_RESET_CODE'
  | 'LOGIN_CODE'

export const loadMailConfigReq = (): Promise<ApiResponse<MailConfigVO>> =>
  axios({ url: '/api/admin/mail/config', method: 'get' })

export const updateMailConfigReq = (data: Partial<MailConfigVO>): Promise<ApiResponse<void>> =>
  requestWithEncryptedPasswords({ url: '/api/admin/mail/config', method: 'put', data }, [
    'password',
  ]) as Promise<ApiResponse<void>>

export const testMailConnectionReq = (data: Partial<MailConfigVO>): Promise<ApiResponse<void>> =>
  requestWithEncryptedPasswords(
    {
      url: '/api/admin/mail/test-connection',
      method: 'post',
      data,
      config: { showDefaultMsg: false },
    },
    ['password']
  ) as Promise<ApiResponse<void>>

export const sendTestMailReq = (
  data: Partial<MailConfigVO> & {
    recipient: string
    templateSubject: string
    templateHtmlContent: string
    templateTextContent: string
  }
): Promise<ApiResponse<void>> =>
  requestWithEncryptedPasswords(
    { url: '/api/admin/mail/test-send', method: 'post', data, config: { showDefaultMsg: false } },
    ['password']
  ) as Promise<ApiResponse<void>>

export const loadMailTemplateReq = (type: MailTemplateType): Promise<ApiResponse<MailTemplateVO>> =>
  axios({ url: `/api/admin/mail/templates/${type}`, method: 'get' })

export const updateMailTemplateReq = (
  type: MailTemplateType,
  data: MailTemplateVO
): Promise<ApiResponse<void>> =>
  axios({ url: `/api/admin/mail/templates/${type}`, method: 'put', data })
