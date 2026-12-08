import { defineSettingFieldContext } from '~/composables/admin/settingFieldContext'
import type { SecurityPageConfig } from '~/types/admin-setting'
import type { AdminHue } from '~/types/admin/hue'

export const SECURITY_ROW_FIELDS = {
  loginEntry: ['secureLoginEntry'],
  showLogin: ['showLogin'],
  twoFactor: ['twoFactorEnable'],
  passkey: ['passkeyEnable', 'passkeyAutoLogin'],
  captcha: ['loginCaptchaMode', 'loginCaptchaFailThreshold', 'loginCaptchaResetWindowMinutes'],
  turnstile: ['loginTurnstileEnable'],
  turnstileSiteKey: ['loginTurnstileSiteKey'],
  turnstileSecret: ['loginTurnstileSecretKey', 'clearLoginTurnstileSecretKey'],
  ipLock: [
    'loginIpLockEnabled',
    'loginIpFailWindowMinutes',
    'loginIpFailThreshold',
    'loginIpLockMinutes',
  ],
  passwordRequire: ['passwordMinLength', 'passwordMinStrength'],
  passwordExpire: ['passwordExpireDays', 'passwordHistoryCount'],
  passwordChangeLogout: ['passwordChangeLogoutSessions'],
  sessionExpire: ['sessionExpireOptions', 'sessionExpireDefault'],
} as const satisfies Record<string, readonly (keyof SecurityPageConfig)[]>

export type SecurityRowName = keyof typeof SECURITY_ROW_FIELDS

export type SecurityErrorName = SecurityRowName | 'turnstileVerify'

export const SECURITY_SECTION_ROWS: Record<string, readonly SecurityRowName[]> = {
  'security-setting-login': ['loginEntry', 'showLogin', 'twoFactor', 'passkey'],
  'security-setting-defense': [
    'captcha',
    'turnstile',
    'turnstileSiteKey',
    'turnstileSecret',
    'ipLock',
  ],
  'security-setting-password': [
    'passwordRequire',
    'passwordExpire',
    'passwordChangeLogout',
    'sessionExpire',
  ],
}

export const SECURITY_SECTION_HUES: Record<string, AdminHue> = {
  'security-setting-login': 'blue',
  'security-setting-defense': 'amber',
  'security-setting-password': 'violet',
}

const fieldContext = defineSettingFieldContext<SecurityRowName, SecurityErrorName>(
  'securityFieldChanges'
)

export const provideSecurityFieldChanges = fieldContext.provide

export const useSecurityFieldChanges = fieldContext.use
