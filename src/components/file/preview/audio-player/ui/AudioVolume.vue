<template>
  <div
    ref="volumeRef"
    class="zf-audio-volume"
    :class="{ 'zf-audio-volume--direct': direct }"
    @pointerenter="showVolume"
    @pointerleave="leaveVolume"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @keydown.esc.prevent.stop="closePanel"
  >
    <AudioButton
      ref="buttonRef"
      :aria-label="store.isSilent ? '取消静音' : '静音'"
      :aria-pressed="store.isSilent"
      :aria-expanded="open"
      :aria-controls="panelId"
      @click="toggleMute"
    >
      <i-mdi-volume-off v-if="store.isSilent" class="h-5 w-5" />
      <i-mdi-volume-low v-else-if="store.volume < 0.5" class="h-5 w-5" />
      <i-mdi-volume-high v-else class="h-5 w-5" />
    </AudioButton>
    <div
      :id="panelId"
      class="zf-audio-volume__panel"
      :class="{ 'zf-audio-volume__panel--open': open }"
      role="group"
      aria-label="音量调节"
      :inert="!open"
      :aria-hidden="!open"
    >
      <div class="zf-audio-volume__track">
        <div class="zf-audio-volume__rail" aria-hidden="true">
          <span :style="{ transform: `scaleY(${volume})` }" />
        </div>
        <div
          class="zf-audio-volume__thumb-position"
          aria-hidden="true"
          :style="{ transform: `translateY(${(1 - volume) * 100}%)` }"
        >
          <span class="zf-audio-volume__thumb" />
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.01"
          :value="volume"
          :aria-valuetext="percentage + '%'"
          aria-label="音量"
          aria-orientation="vertical"
          @pointerdown="dragging = true"
          @input="changeVolume"
        />
      </div>
      <output class="zf-audio-volume__percentage">{{ percentage }}%</output>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useEventListener } from '@vueuse/core'
import AudioButton from '~/components/file/preview/audio-player/ui/AudioButton.vue'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'

const { store, expanded } = useAudioPresentation()
const volumeRef = ref<HTMLElement | null>(null)
const buttonRef = ref<InstanceType<typeof AudioButton> | null>(null)
const open = ref(false)
const dragging = ref(false)
const pointerInside = ref(false)
const keyboard = ref(false)
const direct = ref(false)
const volume = computed(() => (store.isSilent ? 0 : store.volume))
const percentage = computed(() => Math.round(volume.value * 100))
const panelId = computed(() =>
  expanded.value ? 'audio-stage-volume-panel' : 'audio-dock-volume-panel'
)
function showVolume(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  pointerInside.value = true
  open.value = true
}
function leaveVolume() {
  pointerInside.value = false
  if (!dragging.value && !keyboard.value) open.value = false
}
function finishDrag() {
  if (!dragging.value) return
  dragging.value = false
  if (!pointerInside.value && !keyboard.value) open.value = false
}
function changeVolume(event: Event) {
  direct.value = true
  store.setVolume(Number((event.target as HTMLInputElement).value))
}
function toggleMute() {
  direct.value = false
  store.toggleMute()
}
function onFocusIn(event: FocusEvent) {
  if (event.target instanceof HTMLElement && event.target.matches(':focus-visible')) {
    keyboard.value = true
    open.value = true
  }
}
function onFocusOut(event: FocusEvent) {
  if (event.relatedTarget instanceof Node && volumeRef.value?.contains(event.relatedTarget)) return
  keyboard.value = false
  if (!pointerInside.value && !dragging.value) open.value = false
}
function closePanel() {
  buttonRef.value?.$el.focus({ preventScroll: true })
  open.value = false
  keyboard.value = false
}
useEventListener(window, 'pointerup', finishDrag)
useEventListener(window, 'pointercancel', finishDrag)
</script>

<style scoped>
.zf-audio-volume {
  position: relative;
  flex-shrink: 0;
}
.zf-audio-volume__panel {
  position: absolute;
  z-index: 25;
  bottom: calc(100% + 10px);
  left: 50%;
  translate: -50% 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  width: 64px;
  padding: 18px 12px 14px;
  border: 1px solid var(--zf-audio-line);
  border-radius: 14px;
  background: var(--zf-audio-surface);
  box-shadow: var(--zf-audio-popover-shadow);
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transform: translateY(6px) scale(0.97);
  transform-origin: bottom;
  transition:
    opacity 160ms ease-out,
    transform 160ms ease-out,
    visibility 160ms;
}
.zf-audio-volume__panel::after {
  content: '';
  position: absolute;
  top: 100%;
  height: 12px;
  left: 0;
  right: 0;
}
.zf-audio-volume__panel--open {
  opacity: 1;
  visibility: visible;
  pointer-events: auto;
  transform: translateY(0) scale(1);
}
.zf-audio-volume__track {
  position: relative;
  width: 28px;
  height: 128px;
}
.zf-audio-volume__rail {
  position: absolute;
  inset: 6px 12px;
  border-radius: 99px;
  background: var(--zf-audio-line);
}
.zf-audio-volume__rail span {
  display: block;
  width: 100%;
  height: 100%;
  border-radius: inherit;
  background: var(--zf-audio-accent);
  transform-origin: bottom;
  transition: transform 260ms ease-out;
}
.zf-audio-volume__thumb-position {
  position: absolute;
  inset: 6px 0;
  transition: transform 260ms ease-out;
  pointer-events: none;
}
.zf-audio-volume__thumb {
  position: absolute;
  width: 12px;
  height: 12px;
  left: 8px;
  top: -6px;
  border-radius: 50%;
  background: var(--zf-audio-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--zf-audio-accent) 12%, transparent);
}
.zf-audio-volume input {
  appearance: none;
  position: absolute;
  left: 50%;
  top: 50%;
  margin: 0;
  width: 128px;
  height: 28px;
  opacity: 0;
  transform: translate(-50%, -50%) rotate(-90deg);
  touch-action: none;
  cursor: pointer;
}
.zf-audio-volume input::-webkit-slider-thumb {
  appearance: none;
  width: 12px;
  height: 12px;
}
.zf-audio-volume input::-moz-range-thumb {
  width: 12px;
  height: 12px;
  border: 0;
}
.zf-audio-volume__percentage {
  font:
    11px/1.4 'SFMono-Regular',
    Consolas,
    monospace;
  color: var(--zf-audio-ink);
}
.zf-audio-volume--direct .zf-audio-volume__rail span,
.zf-audio-volume--direct .zf-audio-volume__thumb-position {
  transition: none;
}
.zf-audio-volume__track:has(input:focus-visible) {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: 5px;
  border-radius: var(--zf-radius-md);
}
@media (prefers-reduced-motion: reduce) {
  .zf-audio-volume__panel,
  .zf-audio-volume__rail span,
  .zf-audio-volume__thumb-position {
    transition: none;
  }
}
</style>
