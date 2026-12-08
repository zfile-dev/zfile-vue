<template>
  <div
    ref="viewerRef"
    class="zf-pdf-viewer relative flex h-full min-h-0 flex-col bg-page"
    tabindex="-1"
  >
    <div class="relative flex min-h-0 flex-1 overflow-hidden">
      <button
        v-if="navigationOverlayOpen"
        type="button"
        class="zf-scrim absolute inset-0 z-20"
        aria-label="收起文档导航"
        @click="closeNavigation"
      />
      <PdfViewerSidebar
        v-if="navigationDocument"
        v-show="navigationOpen"
        :key="fileUrl"
        :document="navigationDocument"
        :page-count="pageCount"
        :current-page="currentPage"
        :page-aspect-ratios="pageAspectRatios"
        :outline="outlineEntries"
        :outline-loading="outlineLoading"
        :outline-error="outlineError"
        :visible="navigationOpen"
        :overlay="navigationOverlayOpen"
        :class="{ 'absolute inset-y-0 left-0 z-30': isNarrow }"
        @close="closeNavigation"
        @navigate="navigateFromSidebar"
        @retry-outline="reloadOutline"
      />
      <div class="group relative flex min-w-0 flex-1 flex-col" :inert="navigationOverlayOpen">
        <div
          ref="scrollContainerRef"
          class="zf-pdf-viewer__scroll-container zf-scrollbar relative flex-1 overflow-auto"
          :class="{
            'is-dragging': isDraggingView || isTouchActive,
            'touch-none': !isLoading && !loadError,
          }"
          @scroll.passive="onScroll"
          @pointerdown="onScrollPointerDown"
          @pointermove="onScrollPointerMove"
          @pointerup="onScrollPointerUp"
          @pointercancel="onScrollPointerUp"
          @lostpointercapture="onScrollPointerUp"
        >
          <PreviewLoadingState
            v-if="isLoading"
            class="absolute inset-0 z-10 bg-surface/50 backdrop-blur-sm"
            :text="loadingProgress < 100 ? `正在加载 PDF ${loadingProgress}%` : '正在渲染页面…'"
          />

          <PreviewErrorState v-if="loadError" title="PDF 加载失败" :description="loadError">
            <template #actions>
              <el-button v-if="fileUrl" @click="loadPdfDocument">
                <i-heroicons-arrow-path class="h-4 w-4" aria-hidden="true" />
                <span>重新加载</span>
              </el-button>
            </template>
          </PreviewErrorState>

          <div
            v-else
            ref="pdfCanvasContainerRef"
            class="mx-auto flex min-h-[500px] origin-top justify-center"
            :style="{ width: pdfViewCanvasWidth }"
          >
            <div class="pdf-canvas-root w-full py-4">
              <template v-if="showAllPages">
                <div
                  v-for="pageNumber in pageCount"
                  :key="`pdf-page-${pageNumber}`"
                  class="zf-pdf-viewer__page-block"
                >
                  <div
                    class="pdf-page-inner"
                    :data-page-wrapper="pageNumber"
                    :style="{ aspectRatio: pageAspectRatios[pageNumber - 1] }"
                  >
                    <canvas
                      class="pdf-page-canvas"
                      :data-page-number="pageNumber"
                      width="1"
                      height="1"
                    ></canvas>
                    <div
                      class="pdf-page-text-layer textLayer"
                      :data-text-layer-page="pageNumber"
                    ></div>
                  </div>
                </div>
              </template>
              <div v-else class="zf-pdf-viewer__page-block">
                <div
                  class="pdf-page-inner"
                  :data-page-wrapper="page || 1"
                  :style="{ aspectRatio: pageAspectRatios[(page || 1) - 1] }"
                >
                  <canvas
                    class="pdf-page-canvas"
                    :data-page-number="page || 1"
                    width="1"
                    height="1"
                  ></canvas>
                  <div
                    class="pdf-page-text-layer textLayer"
                    :data-text-layer-page="page || 1"
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <template v-if="showPageNav">
          <button
            v-show="currentPage > 1"
            type="button"
            class="zf-pdf-viewer__page-nav zf-glass left-3"
            aria-label="上一页"
            title="上一页 (←)"
            @click="setPage(currentPage - 1)"
          >
            <i-lucide-chevron-left class="h-5 w-5" />
          </button>
          <button
            v-show="currentPage < pageCount"
            type="button"
            class="zf-pdf-viewer__page-nav zf-glass"
            :style="{ right: `calc(0.75rem + ${scrollbarGutter}px)` }"
            aria-label="下一页"
            title="下一页 (→)"
            @click="setPage(currentPage + 1)"
          >
            <i-lucide-chevron-right class="h-5 w-5" />
          </button>
        </template>
      </div>
    </div>
    <div
      v-if="!isLoading && !loadError"
      class="flex shrink-0 items-center justify-between gap-3 border-t border-border-light bg-surface px-4 py-2 text-xs text-secondary"
    >
      <span class="truncate">{{ currentOutlineTitle || fileName }}</span>
      <span class="shrink-0 tabular-nums">第 {{ currentPage }} / {{ pageCount }} 页</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useMagicKeys, useMediaQuery, useStorage } from '@vueuse/core'
import usePdfKeyboardScroll from '~/composables/file/usePdfKeyboardScroll'
import usePdfRenderer from '~/composables/file/usePdfRenderer'
import usePdfOutline from '~/composables/file/usePdfOutline'
import usePdfPageNavigation from '~/composables/file/usePdfPageNavigation'
import PdfViewerSidebar from '~/components/file/preview/PdfViewerSidebar.vue'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import type { PdfNavigationTarget } from '~/types/pdf'
import usePdfTouchGestures from '~/composables/file/usePdfTouchGestures'
import { registerUserPreference } from '~/composables/user-preference/useUserPreferenceSync'
import PreviewErrorState from '~/components/file/preview/PreviewErrorState.vue'
import PreviewLoadingState from '~/components/file/preview/PreviewLoadingState.vue'

const { ArrowLeft, ArrowRight, NumpadAdd, NumpadSubtract, Equal, Minus } = useMagicKeys()

const props = defineProps({
  fileUrl: {
    type: String,
    default: '',
  },
  fileName: {
    type: String,
    default: '',
  },
})

const viewerRef = ref<HTMLElement | null>(null)
const isNarrow = useMediaQuery('(max-width: 767px)')
const navigationOpen = ref(!isNarrow.value)
let navigationTrigger: HTMLElement | null = null
const toast = useToast()
const scrollContainerRef = ref<HTMLElement | null>(null)
const pdfCanvasContainerRef = ref<HTMLElement | null>(null)
const isDraggingView = ref(false)
const scrollbarGutter = ref(0)
let resizeObserver: ResizeObserver | null = null
let dragPointerId: number | null = null
let dragStartClientX = 0
let dragStartClientY = 0
let dragStartScrollLeft = 0
let dragStartScrollTop = 0

const pdfViewCanvasWidthNum = useStorage('zfile-pdf-viewer-zoom', 80)
registerUserPreference({ key: 'zfile-pdf-viewer-zoom', ref: pdfViewCanvasWidthNum })

const pdfViewCanvasWidth = computed(() => {
  return `${pdfViewCanvasWidthNum.value}%`
})

const showAllPages = useStorage('zfile-pdf-viewer-show-all-pages', true)
registerUserPreference({ key: 'zfile-pdf-viewer-show-all-pages', ref: showAllPages })
const page = ref<number | undefined>(showAllPages.value ? undefined : 1)
const pageCount = ref(1)
const tempPage = ref(1)

const fileUrl = computed(() => props.fileUrl)
const fileName = computed(() => props.fileName)

const {
  pdfDocument,
  isLoading,
  loadError,
  loadingProgress,
  pageAspectRatios,
  scheduleRerender,
  loadPdfDocument,
} = usePdfRenderer({
  fileUrl,
  fileName,
  showAllPages,
  page,
  pageCount,
  tempPage,
  pdfCanvasContainerRef,
  scrollContainerRef,
})

const navigationDocument = computed(() =>
  isLoading.value || loadError.value ? null : pdfDocument.value
)
const navigationOverlayOpen = computed(() =>
  Boolean(navigationDocument.value && navigationOpen.value && isNarrow.value)
)
const {
  entries: outlineEntries,
  loading: outlineLoading,
  error: outlineError,
  reload: reloadOutline,
} = usePdfOutline(navigationDocument)
const { currentPage, onScroll, navigate } = usePdfPageNavigation({
  document: pdfDocument,
  scrollContainer: scrollContainerRef,
  canvasContainer: pdfCanvasContainerRef,
  showAllPages,
  page,
  tempPage,
  pageCount,
  isLoading,
  pageAspectRatios,
})
const currentOutlineTitle = computed(() => {
  let current: (typeof outlineEntries.value)[number] | undefined
  for (const entry of outlineEntries.value) {
    if (
      entry.target &&
      entry.target.pageNumber <= currentPage.value &&
      (!current?.target || entry.target.pageNumber >= current.target.pageNumber)
    )
      current = entry
  }
  return current?.title
})
const setNavigationOpen = async (open: boolean) => {
  const root = scrollContainerRef.value
  const target = pdfCanvasContainerRef.value?.querySelector<HTMLElement>(
    `[data-page-wrapper="${currentPage.value}"]`
  )
  const ratio =
    root && target
      ? (root.getBoundingClientRect().top - target.getBoundingClientRect().top) /
        target.clientHeight
      : 0
  navigationOpen.value = open
  await nextTick()
  if (root && target?.isConnected)
    root.scrollTop +=
      target.getBoundingClientRect().top -
      root.getBoundingClientRect().top +
      ratio * target.clientHeight
}
const closeNavigation = () => {
  void setNavigationOpen(false)
  nextTick(() => {
    if (navigationTrigger?.isConnected) navigationTrigger.focus()
    else viewerRef.value?.focus()
  })
}
const toggleNavigation = (event?: MouseEvent) => {
  if (event?.currentTarget instanceof HTMLElement) navigationTrigger = event.currentTarget
  if (navigationOpen.value) closeNavigation()
  else void setNavigationOpen(true)
}
useModalLayerRegistration(() => navigationOverlayOpen.value, {
  source: 'pdf-navigation',
  onEscape: closeNavigation,
})
useDialogBackClose({
  visible: () => navigationOverlayOpen.value,
  close: closeNavigation,
})
watch(isNarrow, (narrow) => {
  if (narrow) closeNavigation()
})
const goToTarget = async (target: PdfNavigationTarget) => {
  try {
    await navigate(target)
  } catch (error) {
    console.error('[PdfViewer] 定位页面失败', { target, error })
    toast.error('无法定位到目标页面')
  }
}
const navigateFromSidebar = async (target: PdfNavigationTarget) => {
  if (isNarrow.value) closeNavigation()
  await goToTarget(target)
}

usePdfKeyboardScroll({
  scrollContainerRef,
  isLoading: computed(() => isLoading.value || navigationOverlayOpen.value),
})

watch(showAllPages, () => {
  scheduleRerender()
})
watch(page, (newVal) => {
  if (newVal && !showAllPages.value) {
    tempPage.value = newVal
    scheduleRerender()
  }
})
watch(pageCount, () => {
  scheduleRerender()
})

const jumpToPage = () => {
  const value = Number.parseInt(String(tempPage.value), 10)
  if (Number.isNaN(value)) {
    tempPage.value = currentPage.value
    return
  }
  void goToTarget({ pageNumber: Math.min(pageCount.value, Math.max(1, value)), top: null })
}

const clampZoomPercent = (value: number) => {
  return Math.max(10, Math.min(500, value))
}

const setZoomPercent = (zoomValue: number | string) => {
  const parsedZoomValue = Number.parseInt(String(zoomValue ?? ''), 10)
  if (Number.isNaN(parsedZoomValue)) {
    return
  }
  pdfViewCanvasWidthNum.value = clampZoomPercent(parsedZoomValue)
}

const { isTouchActive, isPinching } = usePdfTouchGestures({
  scrollContainerRef,
  enabled: computed(() => !isLoading.value && !loadError.value),
  zoomPercent: pdfViewCanvasWidthNum,
  setZoomPercent,
})

watch([pdfViewCanvasWidthNum, isPinching], () => {
  if (!isPinching.value) scheduleRerender()
})

const updateZoom = (delta: number) => {
  setZoomPercent(pdfViewCanvasWidthNum.value + delta)
}

const blurToolbarActiveElement = () => {
  const activeElement = document.activeElement
  if (!(activeElement instanceof HTMLElement)) {
    return
  }
  if (!activeElement.closest('.zf-pdf-viewer__toolbar')) {
    return
  }
  activeElement.blur?.()
}

const stopDragScroll = (event?: PointerEvent) => {
  if (!isDraggingView.value) {
    return
  }
  if (event && dragPointerId !== null && event.pointerId !== dragPointerId) {
    return
  }

  const scrollElement = scrollContainerRef.value
  if (scrollElement?.releasePointerCapture && dragPointerId !== null) {
    try {
      if (scrollElement.hasPointerCapture?.(dragPointerId)) {
        scrollElement.releasePointerCapture(dragPointerId)
      }
    } catch (_error) {
      // 忽略释放 capture 的边界异常
    }
  }

  isDraggingView.value = false
  dragPointerId = null
}

const onScrollPointerDown = (event: PointerEvent) => {
  if (event.pointerType === 'touch') {
    stopDragScroll()
    blurToolbarActiveElement()
    return
  }
  if (event.pointerType && event.pointerType !== 'mouse') {
    return
  }
  if (event.button !== 0 || isLoading.value || loadError.value || isTouchActive.value) {
    return
  }

  const target = event.target
  if (
    target instanceof HTMLElement &&
    target.closest('input, textarea, button, select, a, [contenteditable="true"]')
  ) {
    return
  }

  const scrollElement = scrollContainerRef.value
  if (!scrollElement) {
    return
  }

  blurToolbarActiveElement()

  isDraggingView.value = true
  dragPointerId = event.pointerId
  dragStartClientX = event.clientX
  dragStartClientY = event.clientY
  dragStartScrollLeft = scrollElement.scrollLeft
  dragStartScrollTop = scrollElement.scrollTop

  if (scrollElement.setPointerCapture) {
    scrollElement.setPointerCapture(event.pointerId)
  }
  event.preventDefault()
}

const onScrollPointerMove = (event: PointerEvent) => {
  if (!isDraggingView.value || dragPointerId === null || event.pointerId !== dragPointerId) {
    return
  }

  const scrollElement = scrollContainerRef.value
  if (!scrollElement) {
    return
  }

  const deltaX = event.clientX - dragStartClientX
  const deltaY = event.clientY - dragStartClientY
  scrollElement.scrollLeft = dragStartScrollLeft - deltaX
  scrollElement.scrollTop = dragStartScrollTop - deltaY
  event.preventDefault()
}

const onScrollPointerUp = (event: PointerEvent) => {
  stopDragScroll(event)
}

const setShowAllPages = (value: boolean) => {
  showAllPages.value = value
}

const setTempPage = (value: number) => {
  tempPage.value = value
}

const setPage = (value: number) => {
  void goToTarget({ pageNumber: value, top: null })
}

const showPageNav = computed(() => {
  return !showAllPages.value && !isLoading.value && !loadError.value && pageCount.value > 1
})

const isKeyboardEditElement = () => {
  const activeElement = document.activeElement
  if (!(activeElement instanceof HTMLElement)) {
    return false
  }
  if (activeElement.isContentEditable || activeElement.tagName === 'TEXTAREA') {
    return true
  }
  if (activeElement.tagName !== 'INPUT') {
    return false
  }

  const inputType = activeElement.getAttribute('type')?.toLowerCase() || 'text'
  return !['checkbox', 'radio', 'button', 'submit', 'reset'].includes(inputType)
}

watch(
  () => [ArrowLeft.value, ArrowRight.value],
  (value) => {
    if (isLoading.value || isKeyboardEditElement() || navigationOverlayOpen.value) return
    if (showAllPages.value || page.value === undefined) return
    if (value[0] && page.value > 1) {
      setPage(page.value - 1)
    }
    if (value[1] && page.value < pageCount.value) {
      setPage(page.value + 1)
    }
  }
)

watch(
  () => [NumpadSubtract.value, NumpadAdd.value, Minus.value, Equal.value],
  (value) => {
    if (isKeyboardEditElement()) return

    if (value[0] || value[2]) {
      updateZoom(-5)
    }
    if (value[1] || value[3]) {
      updateZoom(5)
    }
  }
)

defineExpose({
  isLoading,
  showAllPages,
  page,
  currentPage,
  navigationOpen,
  toggleNavigation,
  pageCount,
  tempPage,
  zoomPercent: pdfViewCanvasWidthNum,
  setShowAllPages,
  setTempPage,
  setPage,
  jumpToPage,
  updateZoom,
  setZoomPercent,
})

const updateScrollbarGutter = () => {
  const scrollElement = scrollContainerRef.value
  scrollbarGutter.value = scrollElement ? scrollElement.offsetWidth - scrollElement.clientWidth : 0
}

onMounted(() => {
  let previousWidth = 0
  resizeObserver = new ResizeObserver(([entry]) => {
    updateScrollbarGutter()
    const width = entry.contentRect.width
    if (width === previousWidth) return
    previousWidth = width
    if (!isPinching.value) scheduleRerender()
  })

  watch(
    () => pdfCanvasContainerRef.value,
    (element, oldElement) => {
      if (oldElement && resizeObserver) {
        resizeObserver.unobserve(oldElement)
      }
      if (element && resizeObserver) {
        resizeObserver.observe(element)
      }
    },
    { immediate: true }
  )
})

onUnmounted(() => {
  stopDragScroll()
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
})
</script>

<style scoped>
.zf-pdf-viewer__page-nav {
  @apply absolute top-1/2 z-10 flex h-12 w-10 -translate-y-1/2 items-center justify-center rounded-zf-md border border-border-light text-secondary opacity-0 shadow-sm transition hover:bg-surface hover:text-primary focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp group-hover:opacity-100;
}

@media (hover: none) {
  .zf-pdf-viewer__page-nav {
    @apply opacity-100;
  }
}

.zf-pdf-viewer__scroll-container {
  overflow-anchor: none;
  background: color-mix(in srgb, var(--el-bg-color-page) 78%, rgb(var(--zf-border-rgb)) 22%);
  cursor: grab;
}

.zf-pdf-viewer__scroll-container.is-dragging {
  cursor: grabbing;
  user-select: none;
  -webkit-user-select: none;
}

.zf-pdf-viewer__page-block {
  @apply flex justify-center;
}

.zf-pdf-viewer__page-block + .zf-pdf-viewer__page-block {
  margin-top: 1rem;
}

.pdf-page-inner {
  position: relative;
  display: block;
  width: 100%;
  line-height: 0;
  background: var(--el-color-white);
  box-shadow:
    0 0 0 1px var(--el-border-color-lighter),
    var(--zf-shadow-toast);
}

.pdf-page-canvas {
  @apply absolute inset-0 block w-full max-w-full;
  height: 100%;
  margin: 0 auto;
}

.pdf-page-text-layer {
  position: absolute;
  inset: 0;
}

.textLayer {
  position: absolute;
  text-align: initial;
  inset: 0;
  overflow: clip;
  opacity: 1;
  line-height: 1;
  text-size-adjust: none;
  forced-color-adjust: none;
  transform-origin: 0 0;
  caret-color: CanvasText;
}

.textLayer :is(span, br) {
  color: transparent;
  position: absolute;
  white-space: pre;
  cursor: text;
  transform-origin: 0% 0%;
}

.textLayer span.markedContent {
  top: 0;
  height: 0;
}

.textLayer ::selection {
  background: rgb(0 0 255 / 22%);
}

.textLayer ::-moz-selection {
  background: rgb(0 0 255 / 22%);
}
</style>
