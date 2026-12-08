import { constant } from '~/constant'
import { getFileSuffix } from '~/utils/models/file'

export const GALLERY_MODES = {
  OFF: 'OFF',
  STORAGE: 'STORAGE',
  DIRECTORY_RATIO: 'DIRECTORY_RATIO',
} as const

export type GalleryMode = (typeof GALLERY_MODES)[keyof typeof GALLERY_MODES]

export interface GalleryPolicyInput {
  galleryMode?: unknown
  galleryAutoRatio?: unknown
  galleryAutoMinImageCount?: unknown
}

export interface GalleryPolicy {
  galleryMode: GalleryMode
  galleryAutoRatio: number
  galleryAutoMinImageCount: number
}

export interface GalleryDirectoryEntry {
  name?: string
  displayName?: string
  type?: string
}

export interface GalleryDirectoryStats {
  entryCount: number
  imageCount: number
  imageRatio: number
}

const DEFAULT_AUTO_RATIO = 70
const DEFAULT_MIN_IMAGE_COUNT = 3

const normalizeInteger = (
  value: unknown,
  defaultValue: number,
  min: number,
  max: number
): number => {
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) {
    return defaultValue
  }
  return Math.min(max, Math.max(min, Math.round(parsed)))
}

export const normalizeGalleryMode = (input: GalleryPolicyInput): GalleryMode => {
  const rawMode = String(input.galleryMode || '')
    .trim()
    .toUpperCase()

  if (rawMode === GALLERY_MODES.STORAGE || rawMode === 'STORAGE_DEFAULT') {
    return GALLERY_MODES.STORAGE
  }
  if (rawMode === GALLERY_MODES.DIRECTORY_RATIO || rawMode === 'DIRECTORYRATIO') {
    return GALLERY_MODES.DIRECTORY_RATIO
  }
  return GALLERY_MODES.OFF
}

export const normalizeGalleryPolicy = (input: GalleryPolicyInput): GalleryPolicy => ({
  galleryMode: normalizeGalleryMode(input),
  galleryAutoRatio: normalizeInteger(input.galleryAutoRatio, DEFAULT_AUTO_RATIO, 1, 100),
  galleryAutoMinImageCount: normalizeInteger(
    input.galleryAutoMinImageCount,
    DEFAULT_MIN_IMAGE_COUNT,
    1,
    10000
  ),
})

export const getGalleryDirectoryStats = (
  entries: GalleryDirectoryEntry[]
): GalleryDirectoryStats => {
  const directoryEntries = entries.filter((item) => item.type === 'FILE' || item.type === 'FOLDER')
  const imageCount = directoryEntries.filter((item) => {
    if (item.type !== 'FILE') {
      return false
    }
    const effectiveName = item.displayName || item.name || ''
    return constant.fileTypeMap.image.includes(getFileSuffix(effectiveName))
  }).length
  const entryCount = directoryEntries.length

  return {
    entryCount,
    imageCount,
    imageRatio: entryCount === 0 ? 0 : (imageCount / entryCount) * 100,
  }
}

export const shouldAutoOpenGallery = (
  entries: GalleryDirectoryEntry[],
  policyInput: GalleryPolicyInput
): boolean => {
  const policy = normalizeGalleryPolicy(policyInput)
  const stats = getGalleryDirectoryStats(entries)
  return (
    stats.imageCount >= policy.galleryAutoMinImageCount &&
    stats.imageRatio >= policy.galleryAutoRatio
  )
}
