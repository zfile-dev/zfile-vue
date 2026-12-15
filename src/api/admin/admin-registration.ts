import { saveAdminConfig } from './config-state'
import axios from '~/http/request'

export interface RegistrationConfigVO {
  registrationEnabled: boolean
  registrationEmailVerificationEnabled: boolean
  registrationInviteRequired: boolean
  registrationImageCaptchaEnabled: boolean
  registrationTurnstileEnabled: boolean
  registrationTurnstileSiteKey: string
  registrationTurnstileSecretKey?: string
  registrationTurnstileSecretConfigured?: boolean
  clearRegistrationTurnstileSecretKey?: boolean
  registrationTurnstileToken?: string
  registrationEmailCodeExpireMinutes: number
  registrationEmailCodeResendSeconds: number
  mailConfigured?: boolean
}

export interface InviteBatchVO {
  id: number
  name: string
  remark: string
  maxUsesPerCode: number
  expiresAt: string | null
  enabled: boolean
  createTime: string
  codeCount: number
  usedCount: number
  maxUseCount: number
  remainingUses: number
  exhausted: boolean
}

export interface InviteCodeVO {
  id: number
  batchId: number
  code: string | null
  maskedCode: string
  usedCount: number
  maxUses: number
  revoked: boolean
  exhausted: boolean
  lastUsedAt: string | null
}

export interface InviteUsageVO {
  userId: number
  username: string | null
  nickname: string | null
  email: string | null
  usedAt: string
  userExists: boolean
}

export const loadRegistrationConfigReq = (): Promise<ApiResponse<RegistrationConfigVO>> =>
  axios({ url: '/api/admin/registration/config', method: 'get' })

export const updateRegistrationConfigReq = (
  data: Partial<
    Omit<RegistrationConfigVO, 'mailConfigured' | 'registrationTurnstileSecretConfigured'>
  >,
  reload: () => Promise<void>
): Promise<ApiResponse<void>> =>
  saveAdminConfig(axios({ url: '/api/admin/registration/config', method: 'put', data }), [reload])

export const loadInviteBatchesReq = (): Promise<ApiResponse<InviteBatchVO[]>> =>
  axios({
    url: '/api/admin/registration/invite-batches',
    method: 'get',
    config: { showDefaultMsg: false },
  })

export const generateInviteBatchReq = (data: {
  name: string
  remark?: string
  count: number
  maxUsesPerCode: number
  expiresAt?: string | null
}): Promise<ApiResponse<{ batchId: number; codes: string[] }>> =>
  axios({ url: '/api/admin/registration/invite-batches', method: 'post', data })

export const updateInviteBatchEnabledReq = (
  batchId: number,
  enabled: boolean
): Promise<ApiResponse<void>> =>
  axios({
    url: `/api/admin/registration/invite-batches/${batchId}/enabled?enabled=${enabled}`,
    method: 'put',
  })

export const loadInviteCodesReq = (batchId: number): Promise<ApiResponse<InviteCodeVO[]>> =>
  axios({
    url: `/api/admin/registration/invite-batches/${batchId}/codes`,
    method: 'get',
    config: { showDefaultMsg: false },
  })

export const loadInviteUsagesReq = (codeId: number): Promise<ApiResponse<InviteUsageVO[]>> =>
  axios({
    url: `/api/admin/registration/invite-codes/${codeId}/usages`,
    method: 'get',
    config: { showDefaultMsg: false },
  })

export const updateInviteCodeRevokedReq = (
  codeId: number,
  revoked: boolean
): Promise<ApiResponse<void>> =>
  axios({
    url: `/api/admin/registration/invite-codes/${codeId}/revoked?revoked=${revoked}`,
    method: 'put',
  })

export const deleteInviteBatchReq = (batchId: number): Promise<ApiResponse<void>> =>
  axios({ url: `/api/admin/registration/invite-batches/${batchId}`, method: 'delete' })

export const deleteInviteCodeReq = (codeId: number): Promise<ApiResponse<void>> =>
  axios({ url: `/api/admin/registration/invite-codes/${codeId}`, method: 'delete' })
