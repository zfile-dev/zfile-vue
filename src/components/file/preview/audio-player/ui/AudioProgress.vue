<template>
  <div
    ref="progressRef"
    class="zf-audio-progress"
    :class="{
      'zf-audio-progress--compact': compact,
      'zf-audio-progress--active': previewOpen,
    }"
    @pointerleave="leavePreview"
  >
    <div class="zf-audio-progress__rail" aria-hidden="true">
      <span
        class="zf-audio-progress__buffered"
        :style="{ transform: 'scaleX(' + store.bufferedPercent / 100 + ')' }"
      />
      <span
        class="zf-audio-progress__fill"
        :style="{ transform: 'scaleX(' + store.progressPercent / 100 + ')' }"
      />
    </div>
    <span
      class="zf-audio-progress__thumb"
      aria-hidden="true"
      :style="{ left: 'calc(6px + ' + store.progressPercent / 100 + ' * (100% - 12px))' }"
    />
    <input
      ref="inputRef"
      type="range"
      min="0"
      :max="store.duration"
      step="0.1"
      :value="store.currentTime"
      :disabled="store.duration <= 0"
      aria-label="播放进度"
      :aria-describedby="tooltipId"
      :aria-valuetext="store.formattedCurrentTime + ' / ' + store.formattedDuration"
      @pointerenter="previewPointer"
      @pointermove="previewPointer"
      @pointerdown="startDrag"
      @focus="previewCurrent"
      @blur="leavePreview"
      @input="onInput"
    />
    <div
      :id="tooltipId"
      ref="tooltipRef"
      class="zf-audio-progress__preview"
      :class="{ 'zf-audio-progress__preview--open': previewOpen }"
      role="tooltip"
      :aria-hidden="!previewOpen"
      :style="{ left: previewAnchor + 'px' }"
    >
      <strong class="zf-audio-progress__position">{{ formatClock(previewTime) }}</strong>
      <p v-if="previewLyric" class="zf-audio-progress__lyric">{{ previewLyric }}</p>
      <div class="zf-audio-progress__times">
        <span
          >已播放 <b>{{ store.formattedCurrentTime }}</b></span
        >
        <span
          >总时长 <b>{{ store.formattedDuration }}</b></span
        >
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useEventListener, useMediaQuery, useResizeObserver } from '@vueuse/core'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'
import { formatClock } from '~/utils'

const props = defineProps<{ compact?: boolean }>()
const { store, seek } = useAudioPresentation()
const progressRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const tooltipRef = ref<HTMLElement | null>(null)
const previewOpen = ref(false)
const previewTime = ref(0)
const dragging = ref(false)
const pointerInside = ref(false)
const progressWidth = ref(0)
const tooltipWidth = ref(0)
const hoverSupported = useMediaQuery('(hover: hover)')
const tooltipId = computed(() =>
  props.compact ? 'audio-dock-seek-preview' : 'audio-stage-seek-preview'
)
const previewAnchor = computed(() => {
  const half = tooltipWidth.value / 2
  const width = progressWidth.value
  if (store.duration <= 0 || width <= tooltipWidth.value + 24) return width / 2
  const point = 6 + (previewTime.value / store.duration) * (width - 12)
  return Math.max(half + 12, Math.min(width - half - 12, point))
})
const previewLyric = computed(() => {
  const lyrics = store.currentLyrics
  if (!lyrics || !lyrics.lines.length) return ''
  if (!lyrics.synced) return lyrics.lines[0].text
  for (let index = lyrics.lines.length - 1; index >= 0; index -= 1) {
    if (lyrics.lines[index].time <= previewTime.value) return lyrics.lines[index].text
  }
  return ''
})
function previewPointer(event: PointerEvent) {
  if (store.duration <= 0 || (event.pointerType !== 'mouse' && !dragging.value)) return
  const input = inputRef.value
  if (!input) return
  const bounds = input.getBoundingClientRect()
  pointerInside.value =
    event.clientX >= bounds.left &&
    event.clientX <= bounds.right &&
    event.clientY >= bounds.top &&
    event.clientY <= bounds.bottom
  const ratio = Math.max(0, Math.min(1, (event.clientX - bounds.left - 6) / (bounds.width - 12)))
  previewTime.value = ratio * store.duration
  previewOpen.value = true
}
function previewCurrent() {
  if (store.duration <= 0) return
  previewTime.value = store.currentTime
  previewOpen.value = true
}
function startDrag(event: PointerEvent) {
  dragging.value = true
  previewPointer(event)
}
function leavePreview() {
  pointerInside.value = false
  if (!dragging.value && !inputRef.value?.matches(':focus-visible')) previewOpen.value = false
}
function finishDrag() {
  if (!dragging.value) return
  dragging.value = false
  if (!pointerInside.value || !hoverSupported.value) previewOpen.value = false
}
function onInput(event: Event) {
  const time = Number((event.target as HTMLInputElement).value)
  previewTime.value = time
  previewOpen.value = true
  seek(time)
}
useResizeObserver([progressRef, tooltipRef], () => {
  progressWidth.value = progressRef.value?.clientWidth ?? 0
  tooltipWidth.value = tooltipRef.value?.offsetWidth ?? 0
})
useEventListener(window, 'pointerup', finishDrag)
useEventListener(window, 'pointercancel', finishDrag)
watch(
  () => store.currentTrack?.key,
  () => {
    previewOpen.value = false
    dragging.value = false
  }
)
</script>

<style scoped>
.zf-audio-progress {
  position: relative;
  width: 100%;
  height: 24px;
  flex-shrink: 0;
}
.zf-audio-progress__rail {
  position: absolute;
  top: 9px;
  left: 0;
  right: 0;
  height: 3px;
  background: var(--zf-audio-line);
  transform-origin: top;
  transition: transform 160ms ease;
}
.zf-audio-progress__fill,
.zf-audio-progress__buffered {
  position: absolute;
  inset: 0;
  background: var(--zf-audio-accent);
  transform-origin: left;
}
.zf-audio-progress__buffered {
  background: color-mix(in srgb, var(--zf-audio-muted) 32%, transparent);
}
.zf-audio-progress input {
  appearance: none;
  position: absolute;
  inset: 0;
  width: 100%;
  height: 24px;
  margin: 0;
  opacity: 0;
  cursor: pointer;
  touch-action: pan-y;
}
.zf-audio-progress input::-webkit-slider-thumb {
  appearance: none;
  width: 12px;
  height: 12px;
}
.zf-audio-progress input::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border: 0;
}
.zf-audio-progress__thumb {
  position: absolute;
  top: 4.5px;
  z-index: 1;
  width: 12px;
  height: 12px;
  margin-left: -6px;
  border-radius: 50%;
  background: var(--zf-audio-accent);
  opacity: 0;
  transform: scale(0.65);
  transition:
    opacity 160ms ease,
    transform 160ms ease;
  pointer-events: none;
}
.zf-audio-progress--active .zf-audio-progress__rail {
  transform: scaleY(2);
}
.zf-audio-progress--active .zf-audio-progress__thumb {
  opacity: 1;
  transform: scale(1);
}
.zf-audio-progress:has(input:focus-visible) .zf-audio-progress__rail {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: 3px;
}
.zf-audio-progress__preview {
  position: absolute;
  z-index: 25;
  bottom: calc(100% + 10px);
  width: min(320px, calc(100vw - 24px));
  padding: 14px 16px 12px;
  border: 1px solid var(--zf-audio-line);
  border-radius: var(--zf-radius-lg);
  color: var(--zf-audio-ink);
  background: var(--zf-audio-surface);
  box-shadow: var(--zf-audio-popover-shadow);
  pointer-events: none;
  visibility: hidden;
  opacity: 0;
  translate: -50% 0;
  transform: translateY(4px) scale(0.97);
  transform-origin: bottom;
  transition:
    opacity 125ms ease-out,
    transform 125ms ease-out,
    visibility 125ms;
}
.zf-audio-progress__preview--open {
  opacity: 1;
  visibility: visible;
  transform: translateY(0) scale(1);
}
.zf-audio-progress__position {
  font:
    600 15px/1.4 'SFMono-Regular',
    Consolas,
    monospace;
  color: var(--zf-audio-accent-text);
}
.zf-audio-progress__lyric {
  margin-top: 8px;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.65;
  overflow-wrap: anywhere;
}
.zf-audio-progress__times {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  color: var(--zf-audio-muted);
  font-size: 10px;
}
.zf-audio-progress__times b {
  margin-left: 4px;
  font:
    400 11px/1.5 'SFMono-Regular',
    Consolas,
    monospace;
}
.zf-audio-progress--compact {
  height: 14px;
}
.zf-audio-progress--compact .zf-audio-progress__rail {
  top: 5.5px;
  border-radius: 99px;
}
.zf-audio-progress--compact input {
  height: 14px;
}
.zf-audio-progress--compact .zf-audio-progress__thumb {
  top: 1px;
}
@media (hover: none) {
  .zf-audio-progress--active .zf-audio-progress__rail {
    transform: none;
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-audio-progress__rail,
  .zf-audio-progress__thumb,
  .zf-audio-progress__preview {
    transition: none;
  }
}
</style>
