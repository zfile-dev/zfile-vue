<template>
  <div ref="surface" class="zf-image-canvas" tabindex="-1">
    <div class="zf-image-canvas__stage" @wheel.prevent="onWheel">
      <img
        v-if="src && !imageError"
        :key="activeIndex"
        :src="src"
        :alt="currentImage?.name"
        class="zf-image-canvas__picture"
        :class="{ 'is-dragging': dragging }"
        :style="{ transform }"
        draggable="false"
        @load="complete"
        @error="complete"
        @dblclick="toggleZoom"
        @pointerdown="startDrag"
        @pointermove="drag"
        @lostpointercapture="dragging = false"
      />
    </div>
    <slot />
    <div class="zf-image-canvas__controls">
      <slot name="toolbar" v-bind="{ actions, reset, prev, next, setActiveItem }" />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ImageViewerAction } from 'element-plus'
import useImagePreviewDialog from '~/composables/file/useImagePreviewDialog'

// 弹窗查看器会锁定焦点并接管整个文档的方向键，独立页只在画布内响应操作。
defineOptions({ inheritAttrs: false })
const emit = defineEmits<{ switch: [index: number]; scale: [value: number] }>()
const { activeIndex, currentImage, urlList, imageError, completeCurrentImageRequest } =
  useImagePreviewDialog()
const src = computed(() => urlList.value[activeIndex.value])
const surface = ref<HTMLElement>()
const scale = ref(1)
const rotation = ref(0)
const x = ref(0)
const y = ref(0)
const transform = computed(
  () => `translate(${x.value}px, ${y.value}px) rotate(${rotation.value}deg) scale(${scale.value})`
)
const dragging = ref(false)
let originX = 0
let originY = 0

function complete(event: Event) {
  const image = event.currentTarget as HTMLImageElement
  completeCurrentImageRequest(image.getAttribute('src'), event.type === 'load')
}

function reset() {
  scale.value = 1
  rotation.value = 0
  x.value = 0
  y.value = 0
  dragging.value = false
}

function actions(action: ImageViewerAction) {
  if (action === 'clockwise') rotation.value += 90
  if (action === 'zoomIn') scale.value = Math.min(7, scale.value * 1.2)
  if (action === 'zoomOut') scale.value = Math.max(0.2, scale.value / 1.2)
}
function onWheel(event: WheelEvent) {
  actions(event.deltaY < 0 ? 'zoomIn' : 'zoomOut')
}
function toggleZoom() {
  if (scale.value > 1) reset()
  else scale.value = 2
}
function startDrag(event: PointerEvent) {
  if (event.button !== 0 || !event.isPrimary) return
  surface.value?.focus({ preventScroll: true })
  const image = event.currentTarget as HTMLElement
  image.setPointerCapture(event.pointerId)
  originX = event.clientX - x.value
  originY = event.clientY - y.value
  dragging.value = true
}
function drag(event: PointerEvent) {
  if (!dragging.value || !event.isPrimary) return
  x.value = event.clientX - originX
  y.value = event.clientY - originY
}
function setActiveItem(index: number) {
  const count = urlList.value.length
  if (count > 1) emit('switch', (index + count) % count)
}
const prev = () => setActiveItem(activeIndex.value - 1)
const next = () => setActiveItem(activeIndex.value + 1)
watch(activeIndex, reset)
watch(scale, (value) => emit('scale', value))
onMounted(() => surface.value?.focus({ preventScroll: true }))
defineExpose({ setActiveItem, toggleZoom })
</script>

<style scoped>
.zf-image-canvas {
  @apply relative isolate h-full overflow-hidden outline-none;
  background: var(--zf-preview-mask);
  container-type: size;
}
.zf-image-canvas__stage {
  @apply absolute inset-0 flex items-center justify-center overflow-hidden;
  padding: 32px 12px var(--zf-preview-bottom-space);
}
@media (min-width: 768px) {
  .zf-image-canvas__stage {
    padding-inline: 80px;
  }
}
.zf-image-canvas__picture {
  @apply max-h-full max-w-full cursor-grab touch-none select-none;
}
.zf-image-canvas__picture.is-dragging {
  @apply cursor-grabbing;
}
.zf-image-canvas__controls {
  @apply pointer-events-none absolute inset-x-0 bottom-0 flex justify-center md:bottom-4;
}
@container (height < 400px) {
  .zf-image-canvas__stage {
    padding-block: 8px;
  }
}
</style>
