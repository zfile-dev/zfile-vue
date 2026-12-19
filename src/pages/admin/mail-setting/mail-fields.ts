import { defineSettingFieldContext } from '~/composables/admin/settingFieldContext'
import type { AdminHue } from '~/types/admin/hue'

export const MAIL_SERVICE_ROW_FIELDS = {
  host: ['host'],
  port: ['port'],
  securityMode: ['securityMode'],
  username: ['username'],
  password: ['password'],
  fromAddress: ['fromAddress'],
  fromName: ['fromName'],
  timeout: ['connectionTimeoutMs'],
  emailLogin: ['emailLoginEnabled'],
  registrationEmail: ['registrationEmailVerificationEnabled'],
  passwordReset: ['passwordResetEnabled'],
} as const

export const MAIL_TEMPLATE_ROW_FIELDS = {
  subject: ['subject'],
  htmlContent: ['htmlContent'],
  textContent: ['textContent'],
} as const

export type MailRowName =
  | keyof typeof MAIL_SERVICE_ROW_FIELDS
  | keyof typeof MAIL_TEMPLATE_ROW_FIELDS

export const MAIL_SECTION_ROWS = {
  'mail-smtp': [
    'host',
    'port',
    'securityMode',
    'username',
    'password',
    'fromAddress',
    'fromName',
    'timeout',
  ],
  'mail-account-uses': ['emailLogin', 'passwordReset', 'registrationEmail'],
  'mail-template': ['subject', 'htmlContent', 'textContent'],
} satisfies Record<string, readonly MailRowName[]>

export const MAIL_SECTION_HUES: Record<string, AdminHue> = {
  'mail-smtp': 'blue',
  'mail-account-uses': 'violet',
  'mail-template': 'teal',
}

const fieldContext = defineSettingFieldContext<MailRowName, MailRowName>('mailFieldChanges')

export const provideMailFieldChanges = fieldContext.provide

export const useMailFieldChanges = fieldContext.use
