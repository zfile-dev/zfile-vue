import { defineSettingFieldContext } from '~/composables/admin/settingFieldContext'
import type { AdminHue } from '~/types/admin/hue'

export const LINK_ROW_FIELDS = {
  showPathLink: ['showPathLink'],
  directLinkPrefix: ['directLinkPrefix'],
  showShortLink: ['showShortLink'],
  linkExpireTimes: ['linkExpireTimes'],
  refererType: ['refererType'],
  refererAllowEmpty: ['refererAllowEmpty'],
  refererValue: ['refererValue'],
  rateLimit: ['linkLimitSecond', 'linkDownloadLimit'],
  activeContent: ['allowActiveContentPreview'],
  recordLogs: [
    'recordDirectLinkDownloadLog',
    'recordShortLinkDownloadLog',
    'recordProxyDownloadLog',
    'recordFrontendDownloadLog',
    'recordPreviewLog',
  ],
} as const

export type LinkRowName = keyof typeof LINK_ROW_FIELDS

export const LINK_SECTION_ROWS: Record<string, readonly LinkRowName[]> = {
  'link-setting-direct': ['showPathLink', 'directLinkPrefix'],
  'link-setting-short': ['showShortLink', 'linkExpireTimes'],
  'link-setting-referer': ['refererType', 'refererAllowEmpty', 'refererValue'],
  'link-setting-rate-limit': ['rateLimit'],
  'link-setting-active-content': ['activeContent'],
  'link-setting-download-log': ['recordLogs'],
}

export const LINK_SECTION_HUES: Record<string, AdminHue> = {
  'link-setting-direct': 'blue',
  'link-setting-short': 'violet',
  'link-setting-referer': 'teal',
  'link-setting-rate-limit': 'amber',
  'link-setting-active-content': 'rose',
  'link-setting-download-log': 'sky',
}

const fieldContext = defineSettingFieldContext<LinkRowName, LinkRowName>('linkFieldChanges')

export const provideLinkFieldChanges = fieldContext.provide

export const useLinkFieldChanges = fieldContext.use
