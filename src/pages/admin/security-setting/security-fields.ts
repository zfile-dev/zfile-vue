import { defineSettingFieldContext } from '~/composables/admin/settingFieldContext'
import type { SecurityPageConfig } from '~/types/admin-setting'
import type { AdminHue } from '~/types/admin/hue'

export const SECURITY_ROW_FIELDS = {
  loginEntry: ['secureLoginEntry'],
  passwordLogin: ['passwordLoginEnable'],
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

export const SECURITY_NUMBERS = {
  loginCaptchaFailThreshold: {
    row: 'captcha',
    label: '验证码失败次数',
    bounds: { min: 1, max: 99 },
  },
  loginCaptchaResetWindowMinutes: {
    row: 'captcha',
    label: '验证码重置窗口',
    bounds: { min: 1, max: 1440 },
  },
  loginIpFailWindowMinutes: {
    row: 'ipLock',
    label: 'IP 失败统计窗口',
    bounds: { min: 1, max: 1440 },
  },
  loginIpFailThreshold: { row: 'ipLock', label: 'IP 失败次数', bounds: { min: 1, max: 999 } },
  loginIpLockMinutes: { row: 'ipLock', label: 'IP 锁定时长', bounds: { min: 1, max: 10080 } },
  passwordMinLength: {
    row: 'passwordRequire',
    label: '密码最少位数',
    bounds: { min: 4, max: 128 },
  },
  passwordMinStrength: {
    row: 'passwordRequire',
    label: '密码最低强度',
    bounds: { min: 1, max: 3 },
  },
  passwordExpireDays: {
    row: 'passwordExpire',
    label: '密码过期天数',
    bounds: { min: 0, max: 3650 },
  },
  passwordHistoryCount: {
    row: 'passwordExpire',
    label: '密码历史次数',
    bounds: { min: 0, max: 24 },
  },
} as const satisfies Partial<
  Record<
    keyof SecurityPageConfig,
    { row: SecurityRowName; label: string; bounds: { min: number; max: number } }
  >
>

export const SECURITY_SECTION_ROWS: Record<string, readonly SecurityRowName[]> = {
  'security-setting-login': ['passwordLogin', 'passkey'],
  'security-setting-entry': ['loginEntry', 'showLogin'],
  'security-setting-defense': [
    'twoFactor',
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
  'security-setting-entry': 'teal',
  'security-setting-defense': 'amber',
  'security-setting-password': 'violet',
}

const fieldContext = defineSettingFieldContext<SecurityRowName, SecurityErrorName>(
  'securityFieldChanges'
)

export const provideSecurityFieldChanges = fieldContext.provide

export const useSecurityFieldChanges = fieldContext.use
