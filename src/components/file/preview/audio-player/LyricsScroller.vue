<template>
  <div class="zf-audio-lyrics-wrap">
    <Transition name="zf-audio-return-pill">
      <button
        v-if="followPaused && offscreenDirection === 'up'"
        type="button"
        class="zf-audio-lyrics__return zf-audio-lyrics__return--top"
        data-testid="audio-return-current"
        @click="resumeFollow"
      >
        <i-mdi-arrow-up class="h-3.5 w-3.5" />
        <span>回到当前播放句</span>
      </button>
    </Transition>
    <div
      ref="containerRef"
      class="zf-audio-lyrics"
      @scroll.passive="updateOffscreenDirection"
      @wheel.passive="pauseFollow"
      @touchstart.passive="pauseFollow"
      @pointerdown="onPointerDown"
      @keydown="onKeyDown"
    >
      <div
        class="zf-audio-lyrics__lines"
        :style="
          synced
            ? {
                paddingTop: Math.round(containerHeight * 0.28) + 'px',
                paddingBottom: Math.round(containerHeight * 0.56) + 'px',
              }
            : undefined
        "
      >
        <button
          v-for="(line, index) in lyrics"
          :key="index"
          :ref="(element) => setLineRef(element, index)"
          type="button"
          class="zf-audio-lyrics__line"
          :class="{
            'zf-audio-lyrics__line--current': synced && index === activeIndex,
            'zf-audio-lyrics__line--static': !synced,
          }"
          :disabled="!synced"
          :aria-current="synced && index === activeIndex ? 'true' : undefined"
          :aria-label="synced ? '跳转到歌词：' + line.text : undefined"
          @click.stop="seekLine(line)"
        >
          <span class="zf-audio-lyrics__body">
            <span class="zf-audio-lyrics__main">
              <span
                v-if="synced && index === activeIndex && line.words?.length"
                class="zf-audio-lyrics__words"
              >
                <span
                  v-for="(word, wordIndex) in line.words"
                  :key="wordIndex"
                  class="zf-audio-lyrics__word"
                  :style="{ '--word-fill': activeWordFills[wordIndex] ?? '-8%' }"
                  >{{ word.text }}</span
                >
              </span>
              <template v-else>{{ line.text }}</template>
            </span>
            <span v-if="showTranslation && line.translation" class="zf-audio-lyrics__translation">{{
              line.translation
            }}</span>
          </span>
        </button>
      </div>
    </div>
    <Transition name="zf-audio-return-pill">
      <button
        v-if="followPaused && offscreenDirection === 'down'"
        type="button"
        class="zf-audio-lyrics__return zf-audio-lyrics__return--bottom"
        data-testid="audio-return-current"
        @click="resumeFollow"
      >
        <i-mdi-arrow-down class="h-3.5 w-3.5" />
        <span>回到当前播放句</span>
      </button>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import { usePreferredReducedMotion, useResizeObserver } from '@vueuse/core'
import useAudioPlayerStore, { type LyricsLine } from '~/stores/audio-player'

const AUTO_RESUME_DELAY = 4000

const props = withDefaults(
  defineProps<{
    lyrics: LyricsLine[]
    activeIndex: number
    synced: boolean
    showTranslation?: boolean
  }>(),
  { showTranslation: true }
)
const emit = defineEmits<{ seek: [time: number] }>()
const audioStore = useAudioPlayerStore()
const reducedMotion = usePreferredReducedMotion()
const containerRef = ref<HTMLElement | null>(null)
const lineRefs = new Map<number, HTMLElement>()
const containerHeight = ref(0)
let containerWidth = 0
const followPaused = ref(false)
const offscreenDirection = ref<'up' | 'down' | null>(null)
let resumeTimer: ReturnType<typeof setTimeout> | null = null

const activeWordFills = computed(() => {
  if (!props.synced || props.activeIndex < 0) return []
  const line = props.lyrics[props.activeIndex]
  const words = line?.words
  if (!words?.length) return []
  const now = audioStore.currentTime
  const nextLine = props.lyrics[props.activeIndex + 1]
  return words.map((word, wordIndex) => {
    const nextWord = words[wordIndex + 1]
    const endTime = nextWord?.time ?? nextLine?.time ?? word.time + 0.4
    const duration = Math.max(endTime - word.time, 0.04)
    const ratio = Math.max(0, Math.min(1, (now - word.time) / duration))
    if (reducedMotion.value === 'reduce') return ratio > 0 ? '108%' : '-8%'
    return (-8 + ratio * 116).toFixed(2) + '%'
  })
})

function clearResumeTimer() {
  if (resumeTimer !== null) {
    clearTimeout(resumeTimer)
    resumeTimer = null
  }
}

function setLineRef(element: Element | ComponentPublicInstance | null, index: number) {
  if (element instanceof HTMLElement) lineRefs.set(index, element)
  else lineRefs.delete(index)
}

function updateOffscreenDirection() {
  if (!props.synced || props.activeIndex < 0 || !followPaused.value) {
    offscreenDirection.value = null
    return
  }
  const container = containerRef.value
  const line = lineRefs.get(props.activeIndex)
  if (!container || !line) {
    offscreenDirection.value = null
    return
  }
  const containerRect = container.getBoundingClientRect()
  const lineRect = line.getBoundingClientRect()
  if (lineRect.bottom < containerRect.top + 16) {
    offscreenDirection.value = 'up'
  } else if (lineRect.top > containerRect.bottom - 16) {
    offscreenDirection.value = 'down'
  } else {
    offscreenDirection.value = null
  }
}

function centerCurrent(instant = false) {
  if (!props.synced || followPaused.value) return
  const container = containerRef.value
  const line = lineRefs.get(props.activeIndex)
  if (!container || !line) return
  container.scrollTo({
    top: Math.max(0, line.offsetTop - container.clientHeight * 0.34 + line.offsetHeight / 2),
    behavior: instant || reducedMotion.value === 'reduce' ? 'auto' : 'smooth',
  })
}

function pauseFollow() {
  if (!props.synced) return
  if (!followPaused.value) {
    followPaused.value = true
    const container = containerRef.value
    if (container) container.scrollTo({ top: container.scrollTop, behavior: 'auto' })
  }
  updateOffscreenDirection()
  clearResumeTimer()
  resumeTimer = setTimeout(() => {
    resumeTimer = null
    resumeFollow()
  }, AUTO_RESUME_DELAY)
}

function onPointerDown(event: PointerEvent) {
  if (event.target === containerRef.value) pauseFollow()
}

function onKeyDown(event: KeyboardEvent) {
  if (['PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown'].includes(event.key)) {
    pauseFollow()
  }
}

function resumeFollow() {
  clearResumeTimer()
  followPaused.value = false
  offscreenDirection.value = null
  void nextTick(() => centerCurrent())
}

function seekLine(line: LyricsLine) {
  if (!props.synced || line.time < 0) return
  emit('seek', line.time)
  resumeFollow()
}

useResizeObserver(containerRef, () => {
  const container = containerRef.value
  if (
    !container ||
    (container.clientHeight === containerHeight.value && container.clientWidth === containerWidth)
  )
    return
  containerHeight.value = container.clientHeight
  containerWidth = container.clientWidth
  void nextTick(() => {
    centerCurrent(true)
    updateOffscreenDirection()
  })
})

watch(
  () => props.activeIndex,
  (_index, previous) => {
    void nextTick(() => {
      centerCurrent(previous < 0)
      updateOffscreenDirection()
    })
  }
)
watch(
  () => props.lyrics,
  () => {
    clearResumeTimer()
    followPaused.value = false
    offscreenDirection.value = null
    void nextTick(() => {
      if (containerRef.value) containerRef.value.scrollTop = 0
      centerCurrent(true)
    })
  }
)
watch(
  () => props.showTranslation,
  () => {
    void nextTick(() => {
      centerCurrent(true)
      updateOffscreenDirection()
    })
  }
)

onMounted(() => {
  void nextTick(() => centerCurrent(true))
})

onBeforeUnmount(clearResumeTimer)

defineExpose({ resumeFollow })
</script>

<style scoped>
.zf-audio-lyrics-wrap {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  flex: 1;
}
.zf-audio-lyrics {
  position: relative;
  min-height: 0;
  flex: 1;
  overflow-y: auto;
  overscroll-behavior: contain;
  touch-action: pan-y;
  mask-image: linear-gradient(to bottom, transparent, black 7%, black 88%, transparent);
  scrollbar-width: none;
}
.zf-audio-lyrics::-webkit-scrollbar {
  display: none;
}
.zf-audio-lyrics__return {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  z-index: 4;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 6px 13px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 550;
  white-space: nowrap;
  color: var(--zf-audio-accent-text);
  background: var(--zf-audio-surface);
  border: 1px solid color-mix(in srgb, var(--zf-audio-accent) 32%, transparent);
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.06);
  cursor: pointer;
  transition:
    background-color 160ms ease,
    opacity 180ms ease,
    transform 180ms ease;
}
.zf-audio-lyrics__return:hover {
  background: var(--zf-audio-hover);
}
.zf-audio-lyrics__return:focus-visible {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: 2px;
}
.zf-audio-lyrics__return--top {
  top: 12px;
}
.zf-audio-lyrics__return--bottom {
  bottom: 14px;
}
.zf-audio-return-pill-enter-active,
.zf-audio-return-pill-leave-active {
  transition:
    opacity 180ms ease,
    transform 180ms cubic-bezier(0.22, 1, 0.36, 1);
}
.zf-audio-return-pill-enter-from,
.zf-audio-return-pill-leave-to {
  opacity: 0;
  transform: translate(-50%, 6px);
}
.zf-audio-lyrics__return--top.zf-audio-return-pill-enter-from,
.zf-audio-lyrics__return--top.zf-audio-return-pill-leave-to {
  transform: translate(-50%, -6px);
}
.zf-audio-lyrics__lines {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-block: 12px;
}
.zf-audio-lyrics__line {
  display: block;
  width: 100%;
  min-height: 36px;
  padding: 9px 14px;
  border-radius: var(--zf-radius-lg);
  text-align: left;
  font-size: var(--lyrics-font-size);
  font-weight: 500;
  line-height: 1.55;
  letter-spacing: -0.01em;
  overflow-wrap: anywhere;
  color: var(--zf-audio-lyric-inactive);
  cursor: pointer;
  transition:
    background-color 160ms ease,
    color 220ms ease;
}
.zf-audio-lyrics__body {
  display: flex;
  flex-direction: column;
  gap: 4px;
  transform-origin: left center;
  transform: scale(0.95);
  transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
}
.zf-audio-lyrics__line:not(:disabled):hover {
  background: var(--zf-audio-hover);
}
.zf-audio-lyrics__line--static,
.zf-audio-lyrics__line:disabled {
  color: var(--zf-audio-muted);
  font-weight: 500;
  padding: 6px 8px;
  cursor: text;
}
.zf-audio-lyrics__line--static .zf-audio-lyrics__body,
.zf-audio-lyrics__line:disabled .zf-audio-lyrics__body {
  transform: none;
}
.zf-audio-lyrics__line:focus-visible {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: 2px;
}
.zf-audio-lyrics__line--current {
  color: var(--zf-audio-lyric-highlight);
  font-weight: 650;
}
.zf-audio-lyrics__line--current .zf-audio-lyrics__body {
  transform: scale(1);
}
.zf-audio-lyrics__main {
  display: block;
}
.zf-audio-lyrics__translation {
  display: block;
  font-size: max(13px, calc(var(--lyrics-font-size) * 0.72));
  font-weight: 450;
  line-height: 1.48;
  color: var(--zf-audio-lyric-inactive);
  opacity: 0.86;
  transition:
    color 220ms ease,
    opacity 220ms ease;
}
.zf-audio-lyrics__line--current .zf-audio-lyrics__translation {
  color: var(--zf-audio-ink);
  opacity: 0.78;
  font-weight: 500;
}
.zf-audio-lyrics__words {
  display: inline;
}
.zf-audio-lyrics__word {
  display: inline;
  white-space: pre-wrap;
  background-image: linear-gradient(
    90deg,
    var(--zf-audio-lyric-highlight) calc(var(--word-fill) - 8%),
    color-mix(in srgb, var(--zf-audio-lyric-highlight) 48%, var(--zf-audio-lyric-inactive))
      var(--word-fill),
    var(--zf-audio-lyric-inactive) calc(var(--word-fill) + 8%)
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
@media (max-width: 700px) {
  .zf-audio-lyrics {
    mask-image: linear-gradient(to bottom, transparent, black 10%, black 88%, transparent);
  }
  .zf-audio-lyrics__lines {
    gap: 4px;
  }
  .zf-audio-lyrics__line {
    min-height: 44px;
    padding: 8px 10px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-audio-lyrics__line,
  .zf-audio-lyrics__body,
  .zf-audio-lyrics__translation,
  .zf-audio-lyrics__return,
  .zf-audio-return-pill-enter-active,
  .zf-audio-return-pill-leave-active {
    transition: none;
  }
  .zf-audio-lyrics__body {
    transform: none;
  }
}
</style>
