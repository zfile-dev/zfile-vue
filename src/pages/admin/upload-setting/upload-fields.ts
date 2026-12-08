import { defineSettingFieldContext } from '~/composables/admin/settingFieldContext'
import type { AdminHue } from '~/types/admin/hue'

export interface UploadSettingForm {
  maxFileUploads: number | null
  uploadIgnoreList: string[]
  tusChunkSizeMB: number | null
  onedriveChunkSizeMB: number | null
  s3ChunkSizeMB: number | null
  upyunChunkSizeMB: number | null
  tusStoragePath: string
  tusUploadExpiration: number
  tusMaxUploadSizeMB: number | null
}

export const UPLOAD_ROW_FIELDS = {
  maxFileUploads: ['maxFileUploads'],
  ignoreList: ['uploadIgnoreList'],
  relaySize: ['tusChunkSizeMB', 'tusMaxUploadSizeMB'],
  storagePath: ['tusStoragePath'],
  expiration: ['tusUploadExpiration'],
  directChunk: ['onedriveChunkSizeMB', 's3ChunkSizeMB', 'upyunChunkSizeMB'],
} as const satisfies Record<string, readonly (keyof UploadSettingForm)[]>

export type UploadRowName = keyof typeof UPLOAD_ROW_FIELDS

export type UploadFieldName = keyof UploadSettingForm

export const UPLOAD_SECTION_ROWS: Record<string, readonly UploadRowName[]> = {
  'upload-setting-general': ['maxFileUploads', 'ignoreList'],
  'upload-setting-relay': ['relaySize', 'storagePath', 'expiration'],
  'upload-setting-direct': ['directChunk'],
}

export const UPLOAD_SECTION_HUES: Record<string, AdminHue> = {
  'upload-setting-general': 'blue',
  'upload-setting-relay': 'teal',
  'upload-setting-direct': 'violet',
}

const fieldContext = defineSettingFieldContext<UploadRowName, UploadFieldName>('uploadFieldChanges')

export const provideUploadFieldChanges = fieldContext.provide

export const useUploadFieldChanges = fieldContext.use
