import type { UploadConfigUpdate, UploadConfigVO } from '~/types/admin-setting'
import type { UploadSettingForm } from './upload-fields'

const MB = 1024 * 1024

const toMB = (bytes: number, fallback: number, min = 1) => {
  const value = Number(bytes)
  return !Number.isNaN(value) && value > 0 ? Math.max(min, Math.round(value / MB)) : fallback
}

export const uploadForm = (data: UploadConfigVO): UploadSettingForm => ({
  maxFileUploads: data.maxFileUploads,
  uploadIgnoreList: (data.uploadIgnorePatterns || '').split('\n').filter(Boolean),
  tusChunkSizeMB: toMB(data.tusChunkSize, 40),
  onedriveChunkSizeMB: toMB(data.onedriveChunkSize, 10),
  s3ChunkSizeMB: toMB(data.s3ChunkSize, 5, 5),
  upyunChunkSizeMB: toMB(data.upyunChunkSize, 5),
  tusStoragePath: data.tusStoragePath || '',
  tusUploadExpiration: data.tusUploadExpiration,
  tusMaxUploadSizeMB: toMB(data.tusMaxUploadSize, 10240),
})

// 页面按整数 MiB 展示，未编辑的字段必须保留服务端的字节精度。
export const buildUploadUpdate = (
  form: UploadSettingForm,
  saved: UploadSettingForm
): UploadConfigUpdate => {
  const update: UploadConfigUpdate = {}
  if (form.maxFileUploads !== saved.maxFileUploads && form.maxFileUploads !== null) {
    update.maxFileUploads = form.maxFileUploads
  }
  const patterns = form.uploadIgnoreList.join('\n')
  if (patterns !== saved.uploadIgnoreList.join('\n')) update.uploadIgnorePatterns = patterns
  if (form.tusStoragePath !== saved.tusStoragePath) update.tusStoragePath = form.tusStoragePath
  if (form.tusUploadExpiration !== saved.tusUploadExpiration) {
    update.tusUploadExpiration = form.tusUploadExpiration
  }
  for (const key of [
    'tusChunkSize',
    'onedriveChunkSize',
    's3ChunkSize',
    'upyunChunkSize',
    'tusMaxUploadSize',
  ] as const) {
    const field = `${key}MB` as const
    const value = form[field]
    if (value !== saved[field] && value !== null) update[key] = value * MB
  }
  return update
}
