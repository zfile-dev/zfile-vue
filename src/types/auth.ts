export type LoginFormMethod = 'password' | 'email' | 'external'

export type LoginResult = {
  token: string
  admin: boolean
  adminLoginRedirect?: string
  passwordExpired: boolean
}

export type CheckLoginResult = {
  loginPolicy: string | undefined
  isLogin: boolean | null
  isAdmin: boolean | null
  username: string
  nickname: string
  passwordExpired?: boolean
  ldapManaged: boolean
  adminLoginRedirect: string
}

export type SessionConfigResult = {
  expireOptions: number[]
  expireDefault: number
}

export type LoginVerifyState = {
  requireImageCaptcha?: boolean
  requireTwoFactor?: boolean
  requireTurnstile?: boolean
  turnstileSiteKey?: string
  ipLocked?: boolean
  retryAfterSeconds?: number
}

export type LoginVerifyImgResult = {
  imgBase64: string
  uuid: string
}

export type PasswordResetConfigResult = {
  enabled: boolean
  mailConfigured: boolean
}

export type UserEmailResult = {
  email?: string
  emailVerified?: boolean
  pendingEmail?: string
  hasPassword?: boolean
}

export type SsoLoginItem = {
  id: number
  provider: string
  name: string
  icon: string
  protocolType?: string
}

export type SsoProviderSummary = {
  id: number
  provider: string
  name: string
  icon: string
}

export type SsoExternalAccountSummary = {
  displayName?: string
  username?: string
  maskedEmail?: string
}

export type SsoExchangeResult = {
  action: 'LOGIN_SUCCESS' | 'BIND_REQUIRED' | 'SECOND_FACTOR_REQUIRED' | 'BIND_SUCCESS'
  loginResult?: LoginResult
  bindingToken?: string
  secondFactorToken?: string
  passwordEnabled?: boolean
  passkeyEnabled?: boolean
  provider?: SsoProviderSummary
  externalAccount?: SsoExternalAccountSummary
}
