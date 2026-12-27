import type { FileGroupingSetting } from '~/composables/file/grouping/types'
import type { FilePreviewMode } from '~/types/file-preview'
import { defaultTimeRules } from '~/composables/file/grouping/defaults'
import useGlobalConfigStore from '~/stores/global-config'
import useStorageConfigStore from '~/stores/storage-config'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import { isMobile } from '~/utils'
import type { SettingGallery } from '~/types/gallery'
import { galleryPreviewDefaults } from '~/utils/gallery-settings'
import { imageRequestQueue } from '~/utils/image-request-queue'

type SettingMode = 'pc' | 'mobile'
type ViewType = 'table' | 'card'
type ViewSize = 1 | 2 | 3
type BreadcrumbSize = 1 | 2 | 3
type TableSize = 'small' | 'default' | 'large'

interface SettingInteraction {
  previewMode?: string | null
  fileClickMode: string | null
  folderClickMode: string | null
  actionMode: string | null
  hideToolbarWhenContextMenuOpen?: boolean
}

interface SettingImagePreview {
  mode: string
  gallery: boolean
  enableDownload: boolean
  enableFullscreen: boolean
  enableKeyboard: boolean
  showThumbnails: boolean
  preloadAdjacent: number
  thumbnailDefault: 'expand' | 'collapse' | 'remember'
  thumbnailLastState: boolean
}

interface SettingAudio {
  parseMetadata: boolean
}

interface SettingView {
  size: ViewSize
  breadcrumbSize: BreadcrumbSize
  type: ViewType
}

interface SettingCache {
  view: SettingView
  interaction: SettingInteraction
  grouping: FileGroupingSetting
  gallery: SettingGallery
  imagePreview: SettingImagePreview
  audio: SettingAudio
  htmlPreviewMode?: FilePreviewMode
  markdownPreviewMode?: FilePreviewMode
  markdownPreviewCodeWrap?: boolean
}

type LegacySettingCache = Partial<SettingCache> & {
  mobileActionMode?: 'context' | 'both' | 'toolbar' | string
}

const visible = ref(false)

const globalConfigStore = useGlobalConfigStore()
const storageConfigStore = useStorageConfigStore()
const zfileConfig = globalConfigStore.zfileConfig

const STORAGE_KEY_LEGACY = 'zfile-setting-cache'
const STORAGE_KEY_PC = 'zfile-setting-cache-pc'
const STORAGE_KEY_MOBILE = 'zfile-setting-cache-mobile'

const isObjectRecord = (value: unknown): value is Record<string, unknown> => {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const extend = (source: Record<string, unknown>, target: Record<string, unknown>) => {
  for (const key of Object.keys(source)) {
    const sourceValue = source[key]
    const targetValue = target[key]

    if (targetValue === undefined) {
      target[key] = structuredClone(sourceValue)
      continue
    }

    if (isObjectRecord(sourceValue) && isObjectRecord(targetValue)) {
      extend(sourceValue, targetValue)
    }
  }
}

const buildBaseData = (mode: SettingMode): SettingCache => {
  return {
    view: {
      size: 2,
      breadcrumbSize: 2,
      type: 'table',
    },
    // 交互偏好：仅存「覆盖值」，为空表示跟随系统默认
    interaction: {
      previewMode: null,
      fileClickMode: null,
      folderClickMode: null,
      actionMode: null,
      hideToolbarWhenContextMenuOpen: true,
    },
    grouping: {
      enabled: false,
      mode: 'time',
      includeFolder: false,
      autoMode: true,
      timeRules: defaultTimeRules.map((rule) => ({ ...rule })),
    },
    gallery: {
      ...galleryPreviewDefaults,
      contentPadding: zfileConfig.gallery.contentPadding,
      mobileColumn: zfileConfig.gallery.mobileColumn,
      column: mode === 'mobile' ? zfileConfig.gallery.mobileColumn : zfileConfig.gallery.column,
      columnSpacing: zfileConfig.gallery.columnSpacing,
      rowSpacing: zfileConfig.gallery.rowSpacing,
      showInfo: zfileConfig.gallery.showInfo,
      showInfoMode: zfileConfig.gallery.showInfoMode,
      roundedBorder: zfileConfig.gallery.roundedBorder,
      showBackTop: zfileConfig.gallery.showBackTop,
      showNonImageFile: zfileConfig.gallery.showNonImageFile ?? false,
      cropLongImage: zfileConfig.gallery.cropLongImage ?? true,
    },
    imagePreview: {
      mode: zfileConfig.imagePreview.mode,
      gallery: zfileConfig.imagePreview.gallery,
      enableDownload: zfileConfig.imagePreview.enableDownload ?? true,
      enableFullscreen: zfileConfig.imagePreview.enableFullscreen ?? true,
      enableKeyboard: zfileConfig.imagePreview.enableKeyboard ?? true,
      showThumbnails: zfileConfig.imagePreview.showThumbnails ?? true,
      preloadAdjacent: zfileConfig.imagePreview.preloadAdjacent ?? 1,
      thumbnailDefault: 'collapse',
      thumbnailLastState: false,
    },
    audio: {
      parseMetadata: true,
    },
  }
}

const migrateLegacySettingCache = () => {
  if (typeof window === 'undefined' || typeof localStorage === 'undefined') {
    return
  }

  const hasNewCache =
    !!localStorage.getItem(STORAGE_KEY_PC) || !!localStorage.getItem(STORAGE_KEY_MOBILE)
  if (hasNewCache) {
    return
  }

  const legacyRaw = localStorage.getItem(STORAGE_KEY_LEGACY)
  if (!legacyRaw) {
    return
  }

  try {
    const parsedLegacy = JSON.parse(legacyRaw) as unknown
    const legacy: LegacySettingCache = isObjectRecord(parsedLegacy) ? parsedLegacy : {}
    const pcCache: LegacySettingCache = { ...legacy }
    const mobileCache: LegacySettingCache = { ...legacy }

    // 兼容旧字段：mobileActionMode 仅在移动端生效。
    // 历史行为：即使选择 toolbar，也仍会出现右键/长按菜单，所以迁移时按 both 处理。
    const legacyMobileActionMode = legacy.mobileActionMode
    if (!mobileCache.interaction) {
      mobileCache.interaction = {
        fileClickMode: null,
        folderClickMode: null,
        actionMode: null,
      }
    }
    if (legacyMobileActionMode === 'context') {
      mobileCache.interaction.actionMode = 'context'
    } else if (legacyMobileActionMode === 'both' || legacyMobileActionMode === 'toolbar') {
      mobileCache.interaction.actionMode = 'both'
    }

    localStorage.setItem(STORAGE_KEY_PC, JSON.stringify(pcCache))
    localStorage.setItem(STORAGE_KEY_MOBILE, JSON.stringify(mobileCache))
    localStorage.removeItem(STORAGE_KEY_LEGACY)
    console.info('[setting-cache] migrated legacy cache -> pc/mobile')
  } catch (e) {
    console.warn('[setting-cache] migrate legacy cache failed', e)
  }
}

migrateLegacySettingCache()

const baseDataPc = buildBaseData('pc')
const baseDataMobile = buildBaseData('mobile')

const zfileSettingCachePc = useStorage<SettingCache>(STORAGE_KEY_PC, structuredClone(baseDataPc))
const zfileSettingCacheMobile = useStorage<SettingCache>(
  STORAGE_KEY_MOBILE,
  structuredClone(baseDataMobile)
)

registerUserPreference({
  key: STORAGE_KEY_PC,
  ref: zfileSettingCachePc,
})
registerUserPreference({
  key: STORAGE_KEY_MOBILE,
  ref: zfileSettingCacheMobile,
})

watch(
  zfileSettingCachePc,
  (value) =>
    extend(
      baseDataPc as unknown as Record<string, unknown>,
      value as unknown as Record<string, unknown>
    ),
  { immediate: true, flush: 'sync' }
)
watch(
  zfileSettingCacheMobile,
  (value) =>
    extend(
      baseDataMobile as unknown as Record<string, unknown>,
      value as unknown as Record<string, unknown>
    ),
  { immediate: true, flush: 'sync' }
)

if (!zfileSettingCachePc.value.view?.type) {
  zfileSettingCachePc.value.view = zfileSettingCachePc.value.view || {
    size: 2,
    breadcrumbSize: 2,
    type: 'table',
  }
  zfileSettingCachePc.value.view.type = 'table'
}

if (!zfileSettingCacheMobile.value.view?.type) {
  zfileSettingCacheMobile.value.view = zfileSettingCacheMobile.value.view || {
    size: 2,
    breadcrumbSize: 2,
    type: 'table',
  }
  zfileSettingCacheMobile.value.view.type = 'table'
}

const zfileSettingCache = computed(() => {
  return isMobile.value ? zfileSettingCacheMobile.value : zfileSettingCachePc.value
})

const viewSizeMap: Record<ViewSize, TableSize> = {
  1: 'small',
  2: 'default',
  3: 'large',
}

const resolveTableSize = (size: unknown): TableSize => {
  if (size === 1 || size === 2 || size === 3) {
    return viewSizeMap[size]
  }
  return 'default'
}

const applySetting = () => {
  const value = zfileSettingCache.value
  if (!value) {
    return
  }
  globalConfigStore.zfileConfig.gallery = value.gallery
  imageRequestQueue.setConcurrency(value.gallery.imageConcurrency)
  globalConfigStore.zfileConfig.imagePreview = value.imagePreview
  storageConfigStore.globalConfig.tableSize = resolveTableSize(value.view?.size)
}

watch(() => zfileSettingCache.value, applySetting, {
  immediate: true,
  deep: true,
})

// 服务端配置会整体替换，替换后需重新应用本地偏好。
watch(() => storageConfigStore.globalConfig, applySetting)
watch(() => globalConfigStore.zfileConfig, applySetting)

export default function useSetting() {
  const openSettingVisible = () => {
    visible.value = true
  }

  return {
    visible,
    zfileSettingCache,
    openSettingVisible,
  }
}
