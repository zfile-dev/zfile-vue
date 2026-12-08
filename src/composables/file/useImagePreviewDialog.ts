import useDialog from '~/components/common/dialog/useDialog'
import useGlobalConfigStore from '~/stores/global-config'
import { imageRequestQueue } from '~/utils/image-request-queue'

interface ImagePreviewConfig {
  enableDownload: boolean
  enableFullscreen: boolean
  enableKeyboard: boolean
  showThumbnails: boolean
  preloadAdjacent: number
}

interface ImagePreviewItem {
  name: string
  url: string
  thumbnailUrl?: string | null
}

interface ImagePreviewInputItem {
  name?: string
  url?: string
  thumbnailUrl?: string | null
}

interface OpenImagePreviewParams {
  images?: Array<string | ImagePreviewInputItem | null | undefined>
  index?: number
  source?: string
}

const globalConfigStore = useGlobalConfigStore()
const { visible, openDialog, closeDialog } = useDialog()

const imageList = ref<ImagePreviewItem[]>([])
const activeIndex = ref(0)
const source = ref('file')
const preloadCache = new Set<string>()
const preloadRequests = new Map<string, () => void>()
const viewerImageUrl = ref<string>()
const currentImageLoading = ref(false)
let cancelCurrentRequest: (() => void) | undefined
let finishCurrentRequest: (() => void) | undefined

const DEFAULT_IMAGE_PREVIEW_CONFIG: Readonly<ImagePreviewConfig> = Object.freeze({
  enableDownload: true,
  enableFullscreen: true,
  enableKeyboard: true,
  showThumbnails: true,
  preloadAdjacent: 1,
})

const imagePreviewConfig = computed<ImagePreviewConfig>(() => {
  return {
    ...DEFAULT_IMAGE_PREVIEW_CONFIG,
    ...((globalConfigStore.zfileConfig?.imagePreview || {}) as Partial<ImagePreviewConfig>),
  }
})

const urlList = computed<string[]>(() => {
  const urls = new Array<string>(imageList.value.length)
  if (viewerImageUrl.value !== undefined) {
    urls[activeIndex.value] = viewerImageUrl.value
  }
  return urls
})
const currentImage = computed<ImagePreviewItem | null>(
  () => imageList.value[activeIndex.value] || null
)

const logImagePreview = (action: string, payload: Record<string, unknown> = {}) => {
  if (import.meta.env.DEV) {
    console.log('[image-preview]', action, payload)
  }
}

const getImageNameFromUrl = (url: string, index: number) => {
  if (!url) {
    return `图片${index + 1}`
  }
  try {
    const [pathPart] = url.split('?')
    const [purePath] = pathPart.split('#')
    const fullPath = decodeURIComponent(purePath)
    const segments = fullPath.split('/')
    return segments[segments.length - 1] || `图片${index + 1}`
  } catch {
    return `图片${index + 1}`
  }
}

const buildImageItem = (
  item: string | ImagePreviewInputItem | null | undefined,
  index: number
): ImagePreviewItem | null => {
  if (!item) {
    return null
  }
  if (typeof item === 'string') {
    return {
      name: getImageNameFromUrl(item, index),
      url: item,
    }
  }
  if (!item.url) {
    return null
  }
  return {
    name: item.name || getImageNameFromUrl(item.url, index),
    url: item.url,
    thumbnailUrl: item.thumbnailUrl,
  }
}

const normalizeImageList = (
  images: Array<string | ImagePreviewInputItem | null | undefined> = []
): ImagePreviewItem[] => {
  return images
    .map((item, index) => buildImageItem(item, index))
    .filter((item): item is ImagePreviewItem => Boolean(item))
}

const clampIndex = (index: number, total: number): number => {
  if (total <= 0) {
    return 0
  }
  if (index < 0) {
    return 0
  }
  if (index >= total) {
    return total - 1
  }
  return index
}

const cancelPreloads = () => {
  for (const cancel of preloadRequests.values()) cancel()
  preloadRequests.clear()
}

const cancelCurrentImage = () => {
  cancelCurrentRequest?.()
  cancelCurrentRequest = undefined
  finishCurrentRequest = undefined
  viewerImageUrl.value = undefined
  currentImageLoading.value = false
}

const requestCurrentImage = () => {
  cancelCurrentImage()
  const item = currentImage.value
  if (!item) return
  currentImageLoading.value = true
  cancelCurrentRequest = imageRequestQueue.enqueue({
    priority: 'current',
    start: (finish) => {
      finishCurrentRequest = finish
      viewerImageUrl.value = item.url
      return () => {
        viewerImageUrl.value = undefined
      }
    },
  })
}

const completeCurrentImageRequest = (url: string | null, succeeded: boolean) => {
  if (url !== viewerImageUrl.value) return
  if (succeeded && url !== null) preloadCache.add(url)
  currentImageLoading.value = false
  finishCurrentRequest?.()
  finishCurrentRequest = undefined
  cancelCurrentRequest = undefined
}

const preloadImage = (index: number) => {
  if (typeof Image === 'undefined') {
    return
  }
  const item = imageList.value[index]
  if (!item?.url || preloadCache.has(item.url) || preloadRequests.has(item.url)) {
    return
  }
  const cancel = imageRequestQueue.enqueue({
    priority: 'preload',
    start: (finish) => {
      const image = new Image()
      image.onload = () => {
        preloadCache.add(item.url)
        preloadRequests.delete(item.url)
        finish()
      }
      image.onerror = (event) => {
        console.warn('[image-preview] 图片预加载失败', { name: item.name, url: item.url, event })
        preloadRequests.delete(item.url)
        finish()
      }
      image.src = item.url
      return () => {
        image.onload = null
        image.onerror = null
        image.removeAttribute('src')
      }
    },
  })
  preloadRequests.set(item.url, cancel)
}

const preloadAround = (centerIndex: number) => {
  let count = Number(imagePreviewConfig.value.preloadAdjacent)
  if (Number.isNaN(count)) {
    count = DEFAULT_IMAGE_PREVIEW_CONFIG.preloadAdjacent
  }
  count = Math.min(Math.max(Math.floor(count), 0), 5)
  if (count <= 0) {
    return
  }
  for (let offset = 1; offset <= count; offset++) {
    preloadImage(centerIndex - offset)
    preloadImage(centerIndex + offset)
  }
  logImagePreview('preload', {
    centerIndex,
    preloadAdjacent: count,
  })
}

const open = (params: OpenImagePreviewParams = {}) => {
  const { images = [], index = 0, source: openSource = 'file' } = params
  const normalized = normalizeImageList(images)
  if (normalized.length === 0) {
    logImagePreview('open.skip-empty', { source: openSource })
    return
  }

  cancelCurrentImage()
  cancelPreloads()
  imageList.value = normalized
  preloadCache.clear()
  source.value = openSource
  activeIndex.value = clampIndex(index, normalized.length)

  openDialog()
  logImagePreview('open', {
    source: source.value,
    total: normalized.length,
    activeIndex: activeIndex.value,
  })

  requestCurrentImage()
  preloadAround(activeIndex.value)
}

const setActiveIndex = (index: number, reason = 'switch') => {
  const total = imageList.value.length
  const nextIndex = clampIndex(index, total)
  if (nextIndex === activeIndex.value) return
  cancelPreloads()
  activeIndex.value = nextIndex
  logImagePreview('switch', {
    reason,
    source: source.value,
    activeIndex: nextIndex,
    total,
  })
  requestCurrentImage()
  preloadAround(nextIndex)
}

const closeImagePreview = () => {
  if (!visible.value) {
    return
  }
  logImagePreview('close', {
    source: source.value,
    activeIndex: activeIndex.value,
    total: imageList.value.length,
  })
  closeDialog()
  cancelCurrentImage()
  cancelPreloads()
}

const resetImagePreview = () => {
  cancelCurrentImage()
  cancelPreloads()
  imageList.value = []
  activeIndex.value = 0
  source.value = 'file'
  preloadCache.clear()
}

export default function useImagePreviewDialog() {
  return {
    visible,
    imageList,
    urlList,
    activeIndex,
    currentImage,
    currentImageLoading,
    completeCurrentImageRequest,
    source,
    imagePreviewConfig,
    open,
    setActiveIndex,
    closeImagePreview,
    resetImagePreview,
    logImagePreview,
  }
}
