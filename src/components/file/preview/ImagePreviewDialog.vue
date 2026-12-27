<template>
  <teleport v-if="visible && urlList.length > 0" to="body" :disabled="!!page">
    <div
      ref="root"
      :class="{
        'zf-image-preview--page': page,
        'zf-image-preview--failed': imageError,
        'zf-image-preview--thumbnails': showThumbnails && canShowThumbnails && imageList.length > 1,
      }"
      class="zf-image-preview"
      @focusin="handleControlFocus"
      @focusout="handleControlBlur"
      @dblclick="handleImageDoubleClick"
      @load.capture="handleViewerImageComplete"
      @error.capture="handleViewerImageComplete"
    >
      <component
        :is="page ? ImagePageCanvas : ElImageViewer"
        :key="viewerVersion"
        ref="viewerRef"
        :url-list="urlList"
        :initial-index="activeIndex"
        :show-progress="false"
        :hide-on-click-modal="!page"
        :close-on-press-escape="false"
        :teleported="false"
        @close="handleClose"
        @switch="handleSwitch"
        @rotate="handleRotate"
        @scale="onScale"
        @error="handleError"
      >
        <template #default>
          <div v-if="imageError" class="zf-image-preview__error">
            <PreviewErrorState title="图片加载失败" :description="imageError">
              <template #actions>
                <el-button @click="reloadImage">
                  <i-heroicons-arrow-path class="size-4" aria-hidden="true" />
                  <span>重新加载</span>
                </el-button>
              </template>
            </PreviewErrorState>
          </div>
          <PreviewLoadingState
            v-if="currentImageLoading"
            class="pointer-events-none absolute inset-0"
          />
          <transition name="zf-image-preview-fade">
            <div
              v-show="!isUiHidden && (!page || imageList.length > 1)"
              class="zf-image-preview__header"
              @mouseenter="isControlsHovered = true"
              @mouseleave="isControlsHovered = false"
            >
              <div class="zf-image-preview__info">
                <span class="zf-image-preview__counter">
                  {{ activeIndex + 1 }} / {{ urlList.length }}
                </span>
                <span v-if="!page" class="zf-image-preview__filename" :title="currentImage?.name">{{
                  currentImage?.name
                }}</span>
              </div>
              <button
                v-if="!page && enableFullscreen"
                type="button"
                class="zf-btn-action zf-image-preview__header-button zf-image-preview__mobile-hidden"
                :class="{ active: isFullscreen }"
                :aria-pressed="isFullscreen"
                :title="isFullscreen ? '退出全屏' : '全屏'"
                :aria-label="isFullscreen ? '退出全屏' : '全屏'"
                @click="toggleFullscreen"
              >
                <i-lucide-minimize v-if="isFullscreen" class="zf-image-preview__control-icon" />
                <i-lucide-maximize v-else class="zf-image-preview__control-icon" />
              </button>
              <button
                v-if="!page"
                type="button"
                class="zf-btn-action zf-image-preview__close-btn"
                title="关闭"
                aria-label="关闭"
                @click="handleClose"
              >
                <i-lucide-x class="zf-image-preview__control-icon" />
              </button>
            </div>
          </transition>

          <transition name="zf-image-preview-fade">
            <div
              v-show="!isUiHidden && imageList.length > 1"
              class="zf-image-preview__nav"
              @mouseenter="isControlsHovered = true"
              @mouseleave="isControlsHovered = false"
            >
              <button
                type="button"
                class="zf-image-preview__nav-btn prev"
                title="上一张"
                aria-label="上一张"
                @click="goPrev()"
              >
                <i-lucide-chevron-left class="zf-image-preview__control-icon" />
              </button>
              <button
                type="button"
                class="zf-image-preview__nav-btn next"
                title="下一张"
                aria-label="下一张"
                @click="goNext()"
              >
                <i-lucide-chevron-right class="zf-image-preview__control-icon" />
              </button>
            </div>
          </transition>
        </template>

        <template #toolbar="{ actions, prev, next, reset, setActiveItem }">
          <transition name="zf-image-preview-fade-up">
            <div
              v-show="!isUiHidden && !imageError"
              v-toolbar-api="{ actions, prev, next, reset, setActiveItem }"
              class="zf-image-preview__toolbar-container"
              :class="{ 'is-mobile': isMobile }"
            >
              <ImagePreviewThumbs
                v-if="showThumbnails && canShowThumbnails && imageList.length > 1"
                :images="imageList"
                :active-index="activeIndex"
                @select="handleThumbSelect"
                @mouseenter="isControlsHovered = true"
                @mouseleave="isControlsHovered = false"
              />
              <div
                class="zf-image-preview__toolbar"
                @mouseenter="isControlsHovered = true"
                @mouseleave="isControlsHovered = false"
              >
                <div class="zf-image-preview__zoom">
                  <button
                    type="button"
                    class="zf-btn-action zf-image-preview__tool-btn"
                    title="缩小"
                    aria-label="缩小"
                    @click="actions('zoomOut')"
                  >
                    <i-lucide-minus />
                  </button>
                  <button
                    type="button"
                    class="zf-btn-action zf-image-preview__zoom-value"
                    title="重置缩放"
                    aria-label="重置缩放"
                    @click="reset()"
                  >
                    {{ zoomPercent }}%
                  </button>
                  <button
                    type="button"
                    class="zf-btn-action zf-image-preview__tool-btn"
                    title="放大"
                    aria-label="放大"
                    @click="actions('zoomIn')"
                  >
                    <i-lucide-plus />
                  </button>
                </div>

                <span class="zf-image-preview__divider"></span>

                <button
                  type="button"
                  class="zf-btn-action zf-image-preview__tool-btn"
                  title="向右旋转"
                  aria-label="向右旋转"
                  @click="actions('clockwise')"
                >
                  <i-lucide-rotate-cw />
                </button>
                <button
                  type="button"
                  class="zf-btn-action zf-image-preview__tool-btn"
                  title="适应屏幕"
                  aria-label="适应屏幕"
                  @click="reset()"
                >
                  <i-lucide-scan />
                </button>

                <span class="zf-image-preview__divider"></span>

                <button
                  v-if="canShowThumbnails && imageList.length > 1"
                  type="button"
                  class="zf-btn-action zf-image-preview__tool-btn"
                  :class="{ active: showThumbnails }"
                  :aria-pressed="showThumbnails"
                  title="图片列表"
                  aria-label="图片列表"
                  @click="toggleThumbnails"
                >
                  <i-lucide-gallery-horizontal-end />
                </button>

                <button
                  type="button"
                  class="zf-btn-action zf-image-preview__tool-btn zf-image-preview__mobile-hidden"
                  :class="{ active: isToolbarPinned }"
                  :aria-pressed="isToolbarPinned"
                  :title="isToolbarPinned ? '取消固定工具条' : '固定工具条'"
                  :aria-label="isToolbarPinned ? '取消固定工具条' : '固定工具条'"
                  @click="toggleToolbarPinned"
                >
                  <i-lucide-pin />
                </button>
                <button
                  v-if="enableDownload && !page"
                  type="button"
                  class="zf-btn-action zf-image-preview__tool-btn"
                  title="下载原图"
                  aria-label="下载原图"
                  @click="downloadCurrentImage"
                >
                  <i-lucide-download />
                </button>
              </div>
              <p class="zf-image-preview__help">
                <template v-if="enableKeyboard && imageList.length > 1"
                  >← → 切换图片<span>·</span></template
                >滚轮缩放<span>·</span>双击缩放<span>·</span>Esc
                {{ page?.fullscreen.value ? '退出全屏' : page ? '返回' : '关闭' }}
              </p>
            </div>
          </transition>
        </template>
      </component>
    </div>
  </teleport>
</template>

<script setup lang="ts">
import useFilePreview from '~/composables/file/useFilePreview'
import usePreviewPage from '~/composables/file/usePreviewPage'
import ImagePageCanvas from './ImagePageCanvas.vue'
const page = usePreviewPage()
import type { Directive } from 'vue'
import { ElImageViewer, type ImageViewerAction } from 'element-plus'
import { useIdle } from '@vueuse/core'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import ImagePreviewThumbs from '~/components/file/preview/ImagePreviewThumbs.vue'
import PreviewErrorState from '~/components/file/preview/PreviewErrorState.vue'
import PreviewLoadingState from '~/components/file/preview/PreviewLoadingState.vue'
import useImagePreviewDialog from '~/composables/file/useImagePreviewDialog'
import useStorageConfigStore from '~/stores/storage-config'
import useSetting from '~/composables/header/useSetting'
import {
  observeElementPlusImageViewerScale,
  isElementPlusImageViewerImage,
  requestElementPlusImageViewerFullscreen,
} from '~/utils/element-plus-image-viewer'
import { hasBlockingModalLayer, useModalLayerRegistration } from '~/composables/useModalLayer'
import { isMobile } from '~/utils'

const { zfileSettingCache } = useSetting()
const storageConfigStore = useStorageConfigStore()

const {
  visible,
  imageList,
  urlList,
  activeIndex,
  currentImage,
  currentImageLoading,
  imageError,
  retryImage,
  completeCurrentImageRequest,
  imagePreviewConfig,
  setActiveIndex,
  closeImagePreview,
  resetImagePreview,
  logImagePreview,
} = useImagePreviewDialog()

if (page) useFilePreview().openImage(page.file)

useModalLayerRegistration(() => !page && visible.value, {
  source: 'image-preview',
  onEscape: () => handleClose(),
})

interface ImageViewerToolbarApi {
  actions: (action: ImageViewerAction, options?: Record<string, number | boolean>) => void
  reset: () => void
  prev?: () => void
  next?: () => void
  setActiveItem?: (index: number) => void
}

const root = ref<HTMLElement>()
const viewerRef = ref<InstanceType<typeof ElImageViewer | typeof ImagePageCanvas>>()
const toolbarApi = ref<ImageViewerToolbarApi | null>(null)
const showThumbnails = ref(false)
const isToolbarPinned = ref(false)
const isFullscreen = ref(false)
const pendingSwitchReason = ref('')
const zoomPercent = ref(100)
let stopZoomObserver: (() => void) | null = null

const { idle: isIdle } = useIdle(3000)
const isControlsHovered = ref(false)
const hasControlFocus = ref(false)
const handleControlFocus = (event: FocusEvent) => {
  hasControlFocus.value =
    event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible')
}
const handleControlBlur = (event: FocusEvent) => {
  hasControlFocus.value =
    event.relatedTarget instanceof HTMLButtonElement &&
    event.currentTarget instanceof Node &&
    event.currentTarget.contains(event.relatedTarget)
}
const isUiHidden = computed(
  () =>
    !imageError.value &&
    isIdle.value &&
    !isToolbarPinned.value &&
    !isControlsHovered.value &&
    !hasControlFocus.value
)

const canShowThumbnails = computed(() => imagePreviewConfig.value.showThumbnails !== false)
const enableDownload = computed(() => {
  return (
    imagePreviewConfig.value.enableDownload !== false &&
    !!storageConfigStore.folderConfig?.permission?.download
  )
})
const enableFullscreen = computed(() => imagePreviewConfig.value.enableFullscreen !== false)
const enableKeyboard = computed(() => imagePreviewConfig.value.enableKeyboard !== false)

const vToolbarApi: Directive<HTMLElement, ImageViewerToolbarApi | null | undefined> = {
  mounted(_el, binding) {
    toolbarApi.value = binding.value || null
  },
  updated(_el, binding) {
    toolbarApi.value = binding.value || null
  },
  unmounted() {
    toolbarApi.value = null
  },
}

const clearZoomObserver = () => {
  stopZoomObserver?.()
  stopZoomObserver = null
}

const onScale = (value: number) => {
  zoomPercent.value = Math.round(value * 100)
}
const startZoomObserver = () => {
  if (page) return
  clearZoomObserver()
  nextTick(() => {
    if (!visible.value) {
      return
    }
    stopZoomObserver = observeElementPlusImageViewerScale(onScale)
  })
}

const viewerVersion = ref(0)
const reloadImage = () => {
  // 重建查看器以重新请求相同地址，保留原有签名参数。
  viewerVersion.value++
  zoomPercent.value = 100
  void retryImage()
  startZoomObserver()
}

const handleImageDoubleClick = (event: MouseEvent) => {
  if (!isElementPlusImageViewerImage(event.target) || !toolbarApi.value) return
  if (zoomPercent.value > 100) {
    toolbarApi.value.reset()
  } else {
    toolbarApi.value.actions('zoomIn', { zoomRate: 200 / zoomPercent.value })
  }
}

const handleViewerImageComplete = (event: Event) => {
  const target = event.target
  if (target instanceof HTMLImageElement && isElementPlusImageViewerImage(target)) {
    completeCurrentImageRequest(target.getAttribute('src'), event.type === 'load')
  }
}

const downloadCurrentImage = () => {
  if (!enableDownload.value) {
    return
  }
  const target = currentImage.value
  if (!target?.url) {
    return
  }
  window.open(target.url, '_blank')
  logImagePreview('download', {
    name: target.name,
    activeIndex: activeIndex.value,
  })
}

const syncFullscreenStatus = () => {
  isFullscreen.value = !!document.fullscreenElement
}

const toggleFullscreen = async () => {
  if (!enableFullscreen.value) {
    return
  }
  if (page) {
    page.fullscreen.value = !page.fullscreen.value
    return
  }
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen()
      logImagePreview('fullscreen.exit', {})
      return
    }
    const enteredFullscreen = await requestElementPlusImageViewerFullscreen()
    if (enteredFullscreen) {
      logImagePreview('fullscreen.enter', {})
    }
  } catch (e) {
    console.warn('[image-preview] 切换全屏失败', e)
  }
}

const toggleThumbnails = () => {
  showThumbnails.value = !showThumbnails.value
  zfileSettingCache.value.imagePreview.thumbnailLastState = showThumbnails.value
  logImagePreview('thumbnails.toggle', {
    visible: showThumbnails.value,
  })
}

const toggleToolbarPinned = () => {
  isToolbarPinned.value = !isToolbarPinned.value
  logImagePreview('toolbar.pin.toggle', {
    pinned: isToolbarPinned.value,
  })
}

const handleSwitch = (index: number) => {
  const reason = pendingSwitchReason.value || 'viewer.switch'
  pendingSwitchReason.value = ''
  setActiveIndex(index, reason)
  if (currentImage.value) page?.switchFile(currentImage.value.name)
}

const handleThumbSelect = (index: number) => {
  if (index === activeIndex.value) {
    return
  }
  pendingSwitchReason.value = 'thumb.click'
  if (toolbarApi.value?.setActiveItem) {
    toolbarApi.value.setActiveItem(index)
  } else {
    viewerRef.value?.setActiveItem(index)
  }
}

const hasEditableFocus = () => {
  const activeElement = document.activeElement
  if (!activeElement) {
    return false
  }
  const tagName = activeElement.tagName
  return (
    tagName === 'INPUT' ||
    tagName === 'TEXTAREA' ||
    (activeElement instanceof HTMLElement && activeElement.isContentEditable === true)
  )
}

const onGlobalKeyDown = (event: KeyboardEvent) => {
  if (event.defaultPrevented || !visible.value || event.isComposing) return
  if (
    page &&
    (hasBlockingModalLayer('file-interaction') ||
      (event.target !== document.body &&
        (!root.value || !event.composedPath().includes(root.value))))
  )
    return
  const key = event.key.toLowerCase()
  if (!enableKeyboard.value || imageError.value || hasEditableFocus()) return
  if (page && (event.ctrlKey || event.metaKey || event.altKey)) return
  if (page && (key === 'arrowleft' || key === 'arrowright')) {
    event.preventDefault()
    if (key === 'arrowleft') goPrev()
    else goNext()
    return
  }
  if (page && key === ' ' && !(event.target instanceof HTMLButtonElement)) {
    event.preventDefault()
    const viewer = viewerRef.value
    if (viewer && 'toggleZoom' in viewer) viewer.toggleZoom()
    return
  }
  if ((key === '+' || key === '=' || (page && key === 'arrowup')) && toolbarApi.value?.actions) {
    event.preventDefault()
    toolbarApi.value.actions('zoomIn')
    return
  }
  if ((key === '-' || key === '_' || (page && key === 'arrowdown')) && toolbarApi.value?.actions) {
    event.preventDefault()
    toolbarApi.value.actions('zoomOut')
    return
  }
  if (key === '0' && toolbarApi.value?.reset) {
    event.preventDefault()
    toolbarApi.value.reset()
    return
  }
  if (key === 'f' && enableFullscreen.value) {
    event.preventDefault()
    toggleFullscreen()
    return
  }
  if (key === 'd' && enableDownload.value) {
    event.preventDefault()
    downloadCurrentImage()
    return
  }
  if (key === 't' && canShowThumbnails.value && imageList.value.length > 1) {
    event.preventDefault()
    toggleThumbnails()
  }
}

const exitFullscreenIfNeeded = () => {
  if (document.fullscreenElement) {
    document.exitFullscreen().catch(() => {})
  }
}

const handleClose = () => {
  if (page) {
    if (document.fullscreenElement) exitFullscreenIfNeeded()
    else page.backToDirectory()
    return
  }
  closeImagePreview()
  exitFullscreenIfNeeded()
  pendingSwitchReason.value = ''
  toolbarApi.value = null
  isToolbarPinned.value = false
  resetImagePreview()
}

useDialogBackClose({
  visible: () => visible.value,
  enabled: () => !page && isMobile.value,
  close: handleClose,
})

const goPrev = () => {
  toolbarApi.value?.prev?.()
}

const goNext = () => {
  toolbarApi.value?.next?.()
}

const handleRotate = (deg: number) => {
  logImagePreview('rotate', { deg })
}

const handleError = () => {
  logImagePreview('image.error', {
    activeIndex: activeIndex.value,
    name: currentImage.value?.name,
  })
}

watch(
  () => visible.value,
  (val) => {
    if (val) {
      isControlsHovered.value = false
      hasControlFocus.value = false
      zoomPercent.value = 100
      startZoomObserver()
      const setting = zfileSettingCache.value.imagePreview
      if (setting.thumbnailDefault === 'expand') {
        showThumbnails.value = true
      } else if (setting.thumbnailDefault === 'remember') {
        showThumbnails.value = !!setting.thumbnailLastState
      } else {
        showThumbnails.value = false
      }
      isToolbarPinned.value = false
      logImagePreview('dialog.visible', {
        activeIndex: activeIndex.value,
        total: imageList.value.length,
      })
    } else {
      clearZoomObserver()
    }
  },
  { immediate: true }
)

onMounted(() => {
  window.addEventListener('keydown', onGlobalKeyDown, !page)
  document.addEventListener('fullscreenchange', syncFullscreenStatus)
})

onBeforeUnmount(() => {
  closeImagePreview()
  resetImagePreview()
  clearZoomObserver()
  window.removeEventListener('keydown', onGlobalKeyDown, !page)
  document.removeEventListener('fullscreenchange', syncFullscreenStatus)
})
</script>

<style lang="scss">
.zf-image-preview {
  --zf-preview-bottom-space: 110px;
  --zf-preview-mask: rgb(40 50 63 / 0.68);
  --zf-preview-tool: #252a30e6;
  --zf-preview-tool-line: #ffffff21;
  --zf-preview-tool-hover: #ffffff1f;
  --zf-preview-tool-shadow: #00000022;
  --zf-preview-tool-active: rgb(var(--zfile-primary-rgb) / 0.11);
  --zf-preview-control-radius: var(--zf-radius-md);
  --zf-preview-text: #f0f1f2;
  --zf-preview-top-shade: rgb(16 19 24 / 0.54);
  --zf-preview-text-shadow: #101318;
}
.zf-image-preview--page {
  @apply h-full;
  --zf-preview-mask: #171a20;
}
.zf-image-preview--thumbnails {
  --zf-preview-bottom-space: 180px;
}
.zf-image-preview--failed .el-image-viewer__canvas {
  visibility: hidden;
}

.zf-image-preview__error {
  @apply absolute left-1/2 top-1/2 max-h-[70vh] -translate-x-1/2 -translate-y-1/2 overflow-auto rounded-zf-xl bg-surface px-4;
  width: min(380px, calc(100% - 96px));
}

.zf-image-preview .el-image-viewer__wrapper {
  &.viewer-fade-enter-active,
  &.viewer-fade-leave-active {
    animation: none;
  }
  .el-image-viewer__close,
  .el-image-viewer__prev,
  .el-image-viewer__next {
    display: none;
  }
  .el-image-viewer__mask {
    background: var(--zf-preview-mask);
    backdrop-filter: blur(20px);
    opacity: 1;
    animation: zf-image-preview-reveal 180ms ease-out;
  }
  .el-image-viewer__canvas {
    padding: 84px 88px var(--zf-preview-bottom-space);
    animation: zf-image-preview-reveal 180ms ease-out;
  }
  .el-image-viewer__img {
    box-shadow: 0 12px 60px rgb(0 0 0 / 0.2);
  }
  .el-image-viewer__actions {
    background: transparent;
    border: none;
    padding: 0;
    opacity: 1;
    height: auto;
    border-radius: 0;
    bottom: 16px;
    max-width: calc(100% - 32px);
  }
  .el-image-viewer__actions__inner {
    display: block;
    width: auto;
    height: auto;
    gap: 0;
    padding: 0;
  }
}
@keyframes zf-image-preview-reveal {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-image-preview .el-image-viewer__wrapper {
    .el-image-viewer__mask,
    .el-image-viewer__canvas {
      animation: none;
    }
  }
}
@media screen and (max-width: 767px) {
  .zf-image-preview {
    --zf-preview-bottom-space: 76px;
  }
  .zf-image-preview--thumbnails {
    --zf-preview-bottom-space: 146px;
  }
  .zf-image-preview .el-image-viewer__canvas {
    padding: 64px 12px calc(var(--zf-preview-bottom-space) + env(safe-area-inset-bottom));
  }
  .zf-image-preview .el-image-viewer__wrapper .el-image-viewer__actions {
    bottom: 0;
    left: 0;
    width: 100%;
    max-width: 100%;
    transform: none;
  }
  .zf-image-preview .el-image-viewer__wrapper .el-image-viewer__actions__inner {
    display: flex;
    justify-content: center;
  }
}
</style>

<style lang="scss" scoped>
.zf-image-preview--page .zf-image-preview__header {
  position: absolute;
  height: 40px;
  padding-inline: 16px;
}

.zf-image-preview--page .zf-image-preview__nav .zf-image-preview__nav-btn {
  position: absolute;
}
.zf-image-preview__control-icon {
  width: 18px;
  height: 18px;
}
.zf-image-preview__header {
  @apply pointer-events-none fixed left-0 top-0 z-modal-top flex w-full items-center justify-between gap-5;
  height: 72px;
  padding: 0 26px;
  color: var(--zf-preview-text);
  &::before {
    content: '';
    @apply pointer-events-none absolute inset-x-0 top-0 -z-10;
    bottom: -32px;
    background: linear-gradient(var(--zf-preview-top-shade), transparent);
  }
  .zf-image-preview__info {
    @apply flex min-w-0 flex-1 items-center gap-4;
    text-shadow: 0 1px 5px var(--zf-preview-text-shadow);
  }
  .zf-image-preview__counter {
    @apply shrink-0 tabular-nums;
    font-size: 11px;
  }
  .zf-image-preview__filename {
    @apply truncate font-medium;
    font-size: 13px;
  }
  .zf-image-preview__close-btn,
  .zf-image-preview__header-button {
    @apply pointer-events-auto flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center border transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
    border-radius: var(--zf-preview-control-radius);
    border-color: var(--zf-preview-tool-line);
    background: var(--zf-preview-tool);
    backdrop-filter: blur(16px);
    &:hover {
      background: var(--zf-preview-tool-hover);
    }
  }
  @media screen and (max-width: 767px) {
    @apply gap-3;
    height: 66px;
    padding: 0 14px;
    .zf-image-preview__info {
      gap: 10px;
    }
    .zf-image-preview__filename {
      @apply text-xs;
    }
    .zf-image-preview__mobile-hidden {
      @apply hidden;
    }
  }
}
.zf-image-preview__nav {
  .zf-image-preview__nav-btn {
    @apply pointer-events-auto fixed top-1/2 z-modal-top flex w-10 cursor-pointer items-center justify-center border transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
    height: 52px;
    border-radius: var(--zf-preview-control-radius);
    border-color: var(--zf-preview-tool-line);
    color: var(--zf-preview-text);
    background: var(--zf-preview-tool);
    backdrop-filter: blur(16px);
    transform: translateY(-50%);
    &:hover {
      background: var(--zf-preview-tool-hover);
    }
    &.prev {
      @apply left-5;
    }
    &.next {
      @apply right-5;
    }
    @media screen and (max-width: 767px) {
      @apply h-10;
      width: 34px;
      &.prev {
        @apply left-2;
      }
      &.next {
        @apply right-2;
      }
    }
  }
}
.zf-image-preview__toolbar-container {
  @apply pointer-events-none z-modal-top flex max-w-full flex-col items-center gap-3;
  color: var(--zf-preview-text);
}
.zf-image-preview__toolbar {
  @apply pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-zf-lg border;
  padding: 5px;
  border-color: var(--zf-preview-tool-line);
  background: var(--zf-preview-tool);
  color: var(--zf-preview-text);
  backdrop-filter: blur(20px);
  box-shadow: 0 5px 24px var(--zf-preview-tool-shadow);
  .zf-image-preview__divider {
    @apply h-4 w-px shrink-0;
    margin: 0 3px;
    background: var(--zf-preview-tool-line);
  }
  .zf-image-preview__zoom {
    @apply flex items-center;
  }
  .zf-image-preview__tool-btn,
  .zf-image-preview__zoom-value {
    @apply flex shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent transition-colors duration-150;
    width: 34px;
    height: 34px;
    border-radius: var(--zf-radius-sm);
    color: inherit;
    &:not(.active):hover {
      background: var(--zf-preview-tool-hover);
    }
    &.active {
      @apply text-zp;
      background: var(--zf-preview-tool-active);
    }
    svg {
      width: 18px;
      height: 18px;
    }
  }
  .zf-image-preview__zoom-value {
    @apply text-center text-xs tabular-nums;
    width: 50px;
  }
  button:focus-visible {
    @apply outline outline-2 -outline-offset-2 outline-zp;
  }
}
.zf-image-preview__help {
  @apply m-0 whitespace-nowrap;
  font-size: 11px;
  line-height: 16px;
  text-shadow: 0 1px 6px var(--zf-preview-text-shadow);
  span {
    margin: 0 10px;
  }
}
.zf-image-preview__toolbar-container.is-mobile {
  @apply px-2;
  padding-bottom: calc(12px + env(safe-area-inset-bottom));
  .zf-image-preview__toolbar {
    @apply gap-0 p-1;
  }
  .zf-image-preview__mobile-hidden,
  .zf-image-preview__help {
    @apply hidden;
  }
  .zf-image-preview__tool-btn,
  .zf-image-preview__zoom-value {
    @apply h-10;
  }
  .zf-image-preview__divider {
    @apply mx-0.5;
  }
}
.zf-image-preview-fade-enter-active,
.zf-image-preview-fade-up-enter-active {
  transition: opacity 180ms ease-out;
}
.zf-image-preview-fade-leave-active,
.zf-image-preview-fade-up-leave-active {
  transition: opacity 120ms ease-in;
}
.zf-image-preview-fade-enter-from,
.zf-image-preview-fade-leave-to,
.zf-image-preview-fade-up-enter-from,
.zf-image-preview-fade-up-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .zf-image-preview-fade-enter-active,
  .zf-image-preview-fade-leave-active,
  .zf-image-preview-fade-up-enter-active,
  .zf-image-preview-fade-up-leave-active {
    transition: none;
  }
}
</style>
