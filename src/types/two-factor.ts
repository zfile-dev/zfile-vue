export interface TwoFactorStatus {
  configured: boolean
  enabled: boolean
}

export interface TwoFactorSetupResult {
  qrcode: string
  secret: string
}

export interface TwoFactorVerifyPayload {
  secret?: string
  code?: string
}
