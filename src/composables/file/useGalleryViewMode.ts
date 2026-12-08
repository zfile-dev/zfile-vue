import useRouterData from '~/composables/useRouterData'
import useFileDataStore, { type FileListItem } from '~/stores/file-data'
import {
  GALLERY_MODES,
  getGalleryDirectoryStats,
  normalizeGalleryPolicy,
  shouldAutoOpenGallery,
  type GalleryPolicyInput,
} from '~/utils/gallery-mode'

interface ApplyGalleryPolicyOptions {
  storageKey: string
  path: string
  files: FileListItem[]
  policy: GalleryPolicyInput
}

const GALLERY_MEMORY_KEY = 'zfile-gallery-directory-memory'
const GALLERY_MEMORY_LIMIT = 50

const resolvedDirectoryKey = ref('')
const resolvedStorageKey = ref('')
const manualOverrideDirectoryKey = ref('')

const buildDirectoryKey = (storageKey: string | undefined, path: string | undefined): string => {
  if (!storageKey) {
    return ''
  }
  return `${storageKey}:${path || '/'}`
}

const readGalleryMemory = (): string[] => {
  try {
    const value = JSON.parse(localStorage.getItem(GALLERY_MEMORY_KEY) || '[]')
    return Array.isArray(value) ? value.filter((item) => typeof item === 'string') : []
  } catch {
    return []
  }
}

const rememberGalleryMode = (directoryKey: string, enabled: boolean) => {
  if (!directoryKey) {
    return
  }
  try {
    const memory = readGalleryMemory().filter((item) => item !== directoryKey)
    if (enabled) {
      memory.push(directoryKey)
    }
    localStorage.setItem(GALLERY_MEMORY_KEY, JSON.stringify(memory.slice(-GALLERY_MEMORY_LIMIT)))
  } catch {
    return
  }
}

export const predictGalleryMode = (storageKey: string | undefined, path: string | undefined) => {
  const directoryKey = buildDirectoryKey(storageKey, path)
  return Boolean(directoryKey) && readGalleryMemory().includes(directoryKey)
}

export default function useGalleryViewMode() {
  const fileDataStore = useFileDataStore()
  const { storageKey, currentPath } = useRouterData()

  const setGalleryModeManually = (enabled: boolean) => {
    fileDataStore.imgMode = enabled
    manualOverrideDirectoryKey.value = buildDirectoryKey(storageKey.value, currentPath.value)
    rememberGalleryMode(manualOverrideDirectoryKey.value, enabled)
  }

  const toggleGalleryModeManually = () => {
    setGalleryModeManually(!fileDataStore.imgMode)
  }

  const applyGalleryPolicy = ({
    storageKey: targetStorageKey,
    path,
    files,
    policy: policyInput,
  }: ApplyGalleryPolicyOptions) => {
    const directoryKey = buildDirectoryKey(targetStorageKey, path)
    if (!directoryKey || directoryKey === resolvedDirectoryKey.value) {
      return
    }

    const storageChanged = targetStorageKey !== resolvedStorageKey.value
    const hasManualOverride = manualOverrideDirectoryKey.value === directoryKey
    resolvedDirectoryKey.value = directoryKey
    resolvedStorageKey.value = targetStorageKey
    if (hasManualOverride) {
      return
    }
    manualOverrideDirectoryKey.value = ''

    const policy = normalizeGalleryPolicy(policyInput)
    if (policy.galleryMode === GALLERY_MODES.DIRECTORY_RATIO) {
      fileDataStore.imgMode = shouldAutoOpenGallery(files, policy)
    } else if (storageChanged) {
      fileDataStore.imgMode = policy.galleryMode === GALLERY_MODES.STORAGE
    }
    rememberGalleryMode(directoryKey, fileDataStore.imgMode)

    if (import.meta.env.DEV) {
      const stats = getGalleryDirectoryStats(files)
      console.info('[gallery-auto] resolve-directory', {
        storageKey: targetStorageKey,
        path,
        mode: policy.galleryMode,
        enabled: fileDataStore.imgMode,
        imageCount: stats.imageCount,
        entryCount: stats.entryCount,
        imageRatio: Number(stats.imageRatio.toFixed(2)),
        threshold: policy.galleryAutoRatio,
        minImageCount: policy.galleryAutoMinImageCount,
      })
    }
  }

  const resetGalleryViewMode = () => {
    fileDataStore.imgMode = false
    resolvedDirectoryKey.value = ''
    resolvedStorageKey.value = ''
    manualOverrideDirectoryKey.value = ''
  }

  return {
    applyGalleryPolicy,
    resetGalleryViewMode,
    setGalleryModeManually,
    toggleGalleryModeManually,
  }
}
