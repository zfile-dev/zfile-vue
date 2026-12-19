import { defineSettingFieldContext } from '~/composables/admin/settingFieldContext'
import type { AdminHue } from '~/types/admin/hue'
import type { GuestConfigModel } from './components/GuestAccessSection.vue'

export const GUEST_ROW_FIELDS = {
  guestMode: ['guestHomepageMode'],
  guestScope: ['guestHomepageScope'],
  guestTitle: ['guestHomepageTitle'],
  guestMessage: ['guestHomepageMessage'],
  guestLoginButton: ['guestHomepageShowLoginButton'],
  guestHtml: ['guestIndexHtml'],
} as const satisfies Record<string, readonly (keyof GuestConfigModel)[]>

export const ACCESS_ROW_FIELDS = {
  clientHeaders: ['customClientIpHeaders'],
  trustedProxies: ['trustedProxyCidrs'],
  ipBlocklist: ['accessIpBlocklist'],
  uaBlocklist: ['accessUaBlocklist'],
} as const

export type AccessRowName = keyof typeof GUEST_ROW_FIELDS | keyof typeof ACCESS_ROW_FIELDS

export const ACCESS_SECTION_ROWS: Record<string, readonly AccessRowName[]> = {
  'access-setting-guest': [
    'guestMode',
    'guestScope',
    'guestTitle',
    'guestMessage',
    'guestLoginButton',
    'guestHtml',
  ],
  'access-setting-client-ip': ['clientHeaders', 'trustedProxies'],
  'access-setting-blocklist': ['ipBlocklist', 'uaBlocklist'],
}

export const ACCESS_SECTION_HUES: Record<string, AdminHue> = {
  'access-setting-guest': 'blue',
  'access-setting-client-ip': 'teal',
  'access-setting-blocklist': 'rose',
}

const fieldContext = defineSettingFieldContext<AccessRowName, AccessRowName>('accessFieldChanges')

export const provideAccessFieldChanges = fieldContext.provide

export const useAccessFieldChanges = fieldContext.use
