<template>
  <div class="zf-image-preview__thumbs-container">
    <div
      ref="thumbsWrapRef"
      class="zf-image-preview__thumbs-track zf-scrollbar"
      :class="{ 'cursor-grabbing': isDragging, 'cursor-grab': !isDragging }"
      @keydown="navigate"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <div v-if="before" aria-hidden="true" :style="before" />
      <button
        v-for="{ item, index } in rows"
        :key="index"
        :data-media-index="index"
        type="button"
        :class="['zf-image-preview__thumb-item', { active: index === activeIndex }]"
        :title="item.name || `图片${index + 1}`"
        :aria-label="item.name || `图片${index + 1}`"
        :aria-pressed="index === activeIndex"
        :data-preview-thumb-active="index === activeIndex ? '' : undefined"
        @click.stop="onThumbClick(index, $event)"
      >
        <img
          v-if="item.url"
          v-lazy-image="{ key: `${item.url}-${index}`, url: getThumbSrc(item) }"
          class="zf-image-preview__thumb-image"
          :alt="item.name || `图片${index + 1}`"
          draggable="false"
          @error="handleThumbError(item)"
        />
      </button>
      <div v-if="after" aria-hidden="true" :style="after" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useMediaWindow } from '~/composables/file/useMediaWindow'
import type { PropType } from 'vue'
import { resolveFileUrls } from '~/composables/file/deferredUrls'
import useLazyImageLoading from '~/composables/file/useLazyImageLoading'

interface PreviewThumbImage {
  url?: string
  name?: string
  thumbnailUrl?: string | null
}

const props = defineProps({
  images: {
    type: Array as PropType<PreviewThumbImage[]>,
    default: () => [],
  },
  activeIndex: {
    type: Number,
    default: 0,
  },
})

const emit = defineEmits<{
  select: [index: number]
}>()

const thumbsWrapRef = ref<HTMLElement | null>(null)
const { vLazyImage } = useLazyImageLoading({
  root: thumbsWrapRef,
  margin: { x: 128, y: 0 },
})

const failedThumbnails = reactive(new Set<string>())

const getThumbSrc = (item: PreviewThumbImage) =>
  item.thumbnailUrl && !failedThumbnails.has(item.thumbnailUrl) ? item.thumbnailUrl : item.url || ''

const handleThumbError = (item: PreviewThumbImage) => {
  if (item.thumbnailUrl) {
    failedThumbnails.add(item.thumbnailUrl)
  }
}

const { rows, before, after, navigate } = useMediaWindow(
  thumbsWrapRef,
  () => props.images,
  () => props.activeIndex,
  () => true,
  71
)

watch(
  rows,
  (current, _, onCleanup) => {
    const controller = new AbortController()
    onCleanup(() => controller.abort())
    void resolveFileUrls(
      current.map(({ item }) => item),
      controller.signal
    ).catch(() => {
      // 点击缩略图时由主图请求重试并提示。
    })
  },
  { immediate: true }
)

const selectThumb = (index: number) => {
  emit('select', index)
}

const isDragging = ref(false)
const dragStartX = ref(0)
const dragScrollLeft = ref(0)
const hasDragged = ref(false)

const onPointerDown = (e: PointerEvent) => {
  const wrap = thumbsWrapRef.value
  hasDragged.value = false
  if (!wrap || e.pointerType !== 'mouse' || e.button !== 0) return
  isDragging.value = true
  dragStartX.value = e.clientX
  dragScrollLeft.value = wrap.scrollLeft
}

const onPointerMove = (e: PointerEvent) => {
  const wrap = thumbsWrapRef.value
  if (!isDragging.value || !wrap) return
  const dx = e.clientX - dragStartX.value
  if (Math.abs(dx) > 3) {
    hasDragged.value = true
    wrap.setPointerCapture(e.pointerId)
  }
  wrap.scrollLeft = dragScrollLeft.value - dx
}

const onPointerUp = (e: PointerEvent) => {
  if (!isDragging.value) return
  isDragging.value = false
  if (thumbsWrapRef.value?.hasPointerCapture(e.pointerId)) {
    thumbsWrapRef.value.releasePointerCapture(e.pointerId)
  }
}

const onThumbClick = (index: number, event: MouseEvent) => {
  if (hasDragged.value && event.detail !== 0) return
  selectThumb(index)
}
</script>

<style lang="scss" scoped>
.zf-image-preview__thumbs-container {
  @apply pointer-events-none flex min-w-0 justify-center;
  max-width: calc(100vw - 32px);
}
.zf-image-preview__thumbs-track {
  @apply pointer-events-auto flex min-w-0 max-w-full overflow-x-auto;
  gap: 7px;
  padding: 6px;
  border-radius: var(--zf-preview-control-radius);
  background: var(--zf-preview-tool);
  touch-action: pan-x;
  --zf-scrollbar-size: 4px;
  --zf-scrollbar-thumb-bg: rgb(255 255 255 / 0.2);
  --zf-scrollbar-thumb-bg-hover: rgb(255 255 255 / 0.4);
  --zf-scrollbar-thumb-radius: 3px;
  --zf-scrollbar-thumb-border: 0;
}
.zf-image-preview__thumb-item {
  @apply relative w-16 shrink-0 cursor-pointer overflow-hidden rounded-zf-sm border border-transparent bg-transparent transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp;
  height: 46px;
  padding: 3px;
  opacity: 0.65;
  img {
    @apply block h-full w-full object-cover;
    border-radius: 3px;
  }
  &:hover {
    @apply opacity-100;
  }
  &.active {
    @apply border-zp opacity-100;
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-image-preview__thumb-item {
    transition: none;
  }
}
</style>
