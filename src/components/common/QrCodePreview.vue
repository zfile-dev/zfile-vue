<template>
  <div
    class="zf-qrcode-preview group relative inline-block overflow-hidden"
    v-bind="attrs"
    @click="toggleOverlay"
    @mouseleave="overlayVisible = false"
  >
    <el-image :src="props.src" :alt="props.alt" :fit="props.imgFit" class="block h-full w-full" />

    <div
      v-if="props.showDownload"
      class="zf-qrcode-preview__overlay pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-surface/80 backdrop-blur-sm transition-opacity duration-300"
      :class="
        overlayVisible
          ? 'opacity-100'
          : 'opacity-0 group-focus-within:opacity-100 group-hover:opacity-100'
      "
    >
      <button
        type="button"
        class="zf-qrcode-preview__download-pill pointer-events-auto inline-flex cursor-pointer items-center gap-3 rounded-full border border-border-dark bg-overlay py-2 pl-3 pr-6 text-sm font-medium text-regular shadow-lg transition-[transform,box-shadow] duration-300 hover:shadow-xl focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-zp disabled:pointer-events-none"
        :class="[
          downloading ? 'cursor-wait' : '',
          overlayVisible
            ? 'translate-y-0 scale-100'
            : 'translate-y-1 scale-90 focus-visible:translate-y-0 focus-visible:scale-100 group-focus-within:translate-y-0 group-focus-within:scale-100 group-hover:translate-y-0 group-hover:scale-100',
        ]"
        :disabled="downloading || downloaded"
        :aria-busy="downloading"
        :aria-label="downloadButtonLabel"
        data-testid="qrcode-download"
        @click.stop="downloadAsPng"
      >
        <Transition name="zf-qrcode-pill-swap" mode="out-in">
          <span v-if="downloading" key="loading" class="inline-flex items-center gap-3">
            <span
              class="flex h-7 w-7 items-center justify-center rounded-full bg-zp/10 text-zp dark:bg-zp/20"
            >
              <i-mdi-loading class="animate-spin text-base" />
            </span>
            <span>下载中</span>
          </span>
          <span
            v-else-if="downloaded"
            key="done"
            class="inline-flex items-center gap-3 text-success"
          >
            <span class="flex h-7 w-7 items-center justify-center rounded-full bg-success-soft">
              <i-mdi-check class="text-base" />
            </span>
            <span>已开始下载</span>
          </span>
          <span v-else key="idle" class="inline-flex items-center gap-3">
            <span
              class="flex h-7 w-7 items-center justify-center rounded-full bg-zp/10 text-zp dark:bg-zp/20"
            >
              <i-mdi-arrow-down class="zf-qrcode-preview__download-arrow text-base" />
            </span>
            <span class="relative h-5 w-16 overflow-hidden text-center leading-5">
              <span
                class="block transition-transform duration-300 group-focus-within:-translate-y-5 group-hover:-translate-y-5"
                :class="overlayVisible ? '-translate-y-5' : ''"
              >
                下载
              </span>
              <span
                class="absolute inset-x-0 top-5 block text-zp transition-transform duration-300 group-focus-within:-translate-y-5 group-hover:-translate-y-5"
                :class="overlayVisible ? '-translate-y-5' : ''"
              >
                保存 PNG
              </span>
            </span>
          </span>
        </Transition>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useAttrs } from 'vue'
import { downloadBlob } from '~/utils/download'

const toast = useToast()
defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    src: string
    showDownload?: boolean
    filename?: string
    alt?: string
    imgFit?: 'fill' | 'contain' | 'cover' | 'none' | 'scale-down'
  }>(),
  {
    showDownload: true,
    filename: 'qrcode.png',
    alt: '',
    imgFit: 'contain',
  }
)

const attrs = useAttrs()
const downloading = ref(false)
const downloaded = ref(false)
const overlayVisible = ref(false)
let feedbackTimer: number | undefined

const downloadButtonLabel = computed(() => {
  if (downloading.value) return '正在下载二维码'
  if (downloaded.value) return '二维码已开始下载'
  return '下载二维码'
})

const toggleOverlay = () => {
  if (props.showDownload) {
    overlayVisible.value = !overlayVisible.value
  }
}

const clearFeedbackTimer = () => {
  window.clearTimeout(feedbackTimer)
  feedbackTimer = undefined
}

const closeDownloadFeedback = () => {
  downloaded.value = false
  overlayVisible.value = false
}

const downloadAsPng = async () => {
  if (!props.src || downloading.value) {
    return
  }
  clearFeedbackTimer()
  downloaded.value = false
  downloading.value = true
  try {
    const image = await loadImage(props.src)
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth || image.width
    canvas.height = image.naturalHeight || image.height
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Canvas not supported')
    }
    ctx.drawImage(image, 0, 0)
    downloadBlob(await canvasToBlob(canvas), props.filename || 'qrcode.png')
    downloaded.value = true
    feedbackTimer = window.setTimeout(closeDownloadFeedback, 1600)
  } catch (error) {
    console.error('Failed to download QR code', error)
    toast.error('二维码下载失败，请重试')
  } finally {
    downloading.value = false
  }
}

const loadImage = (src: string) => {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

const canvasToBlob = (canvas: HTMLCanvasElement) => {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) {
        resolve(blob)
      } else {
        reject(new Error('Failed to convert canvas to blob'))
      }
    }, 'image/png')
  })
}

onBeforeUnmount(clearFeedbackTimer)
</script>

<style scoped>
.zf-qrcode-preview__download-pill:hover .zf-qrcode-preview__download-arrow {
  animation: zf-qrcode-download-nudge 0.7s ease-in-out infinite;
}

@keyframes zf-qrcode-download-nudge {
  0%,
  100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(2px);
  }
}

.zf-qrcode-pill-swap-enter-active,
.zf-qrcode-pill-swap-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.zf-qrcode-pill-swap-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

.zf-qrcode-pill-swap-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .zf-qrcode-preview__download-pill:hover .zf-qrcode-preview__download-arrow {
    animation: none;
  }

  .zf-qrcode-pill-swap-enter-active,
  .zf-qrcode-pill-swap-leave-active {
    transition-duration: 0.01ms;
  }
}
</style>
