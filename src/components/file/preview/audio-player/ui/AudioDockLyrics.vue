<template>
  <div
    ref="viewportRef"
    class="zf-audio-dock-lyrics"
    :title="text"
    :class="{
      'zf-audio-dock-lyrics--scrolling':
        isMobileLayout && overflow > 0 && reducedMotion !== 'reduce',
    }"
    :style="{
      '--zf-lyric-fade-start': `${Math.min(5, offset)}px`,
      '--zf-lyric-fade-end': `${Math.min(8, overflow - offset)}px`,
    }"
    data-testid="audio-dock-lyrics"
  >
    <span
      ref="trackRef"
      class="zf-audio-dock-lyrics__track"
      :style="{ transform: `translate3d(-${offset}px, 0, 0)` }"
      ><template v-if="activeWords.length"
        ><span
          v-for="(word, index) in activeWords"
          :key="`${activeIndex}-${index}`"
          class="zf-audio-dock-lyrics__word"
          :style="wordStyle(index)"
          >{{ word.text }}</span
        ></template
      ><template v-else>{{ text }}</template></span
    >
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useResizeObserver } from '@vueuse/core'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'
import useCurrentLyricLine from '~/composables/audio/useCurrentLyricLine'
const { store, reducedMotion, isMobileLayout } = useAudioPresentation()
const { activeIndex } = useCurrentLyricLine()
const viewportRef = ref<HTMLElement | null>(null)
const trackRef = ref<HTMLElement | null>(null)
const viewportWidth = ref(0)
const contentWidth = ref(0)
const overflow = computed(() => Math.max(0, contentWidth.value - viewportWidth.value))
const activeWords = computed(() => {
  if (store.isLyricsLoading || !store.currentLyrics?.synced || activeIndex.value < 0) return []
  return store.currentLyrics.lines[activeIndex.value].words ?? []
})
const text = computed(() => {
  if (store.isLyricsLoading) return '正在读取歌词…'
  const lyrics = store.currentLyrics
  if (!lyrics || lyrics.lines.length === 0) return '暂无歌词'
  if (!lyrics.synced) return lyrics.lines.map((line) => line.text).join('　')
  if (activeIndex.value < 0) return '前奏'
  return lyrics.lines[activeIndex.value].text || '♪'
})
const offset = computed(() => {
  if (!isMobileLayout.value || reducedMotion.value === 'reduce' || overflow.value <= 0) return 0
  const lyrics = store.currentLyrics
  if (!lyrics || lyrics.lines.length === 0) return 0
  if (!lyrics.synced) {
    const cycle = overflow.value / 24 + 2
    return Math.min(overflow.value, Math.max(0, ((store.currentTime % cycle) - 1) * 24))
  }
  if (activeIndex.value < 0) return 0
  const start = lyrics.lines[activeIndex.value].time
  const end =
    activeIndex.value + 1 < lyrics.lines.length
      ? lyrics.lines[activeIndex.value + 1].time
      : store.duration
  if (end <= start) return 0
  return overflow.value * Math.min(1, Math.max(0, (store.currentTime - start) / (end - start)))
})
function measure() {
  viewportWidth.value = viewportRef.value?.clientWidth ?? 0
  contentWidth.value = trackRef.value?.scrollWidth ?? 0
}
function wordStyle(index: number) {
  const word = activeWords.value[index]
  const nextWord = activeWords.value[index + 1]
  const nextLine = store.currentLyrics?.lines[activeIndex.value + 1]
  const end = nextWord?.time ?? nextLine?.time ?? word.time + 0.4
  const duration = Math.max(0.04, end - word.time)
  const ratio = Math.max(0, Math.min(1, (store.currentTime - word.time) / duration))
  return {
    '--zf-audio-word-fill': `${(-8 + ratio * 116).toFixed(2)}%`,
  }
}
useResizeObserver([viewportRef, trackRef], measure)
watch(text, measure, { flush: 'post' })
</script>

<style scoped>
.zf-audio-dock-lyrics {
  width: 100%;
  min-width: 0;
  color: var(--zf-audio-lyric-highlight);
  font-size: 12px;
  line-height: 1.45;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.zf-audio-dock-lyrics__track {
  display: inline-block;
  white-space: nowrap;
}
.zf-audio-dock-lyrics__word {
  display: inline;
  white-space: pre;
  background-image: linear-gradient(
    90deg,
    var(--zf-audio-lyric-highlight) calc(var(--zf-audio-word-fill) - 8%),
    color-mix(in srgb, var(--zf-audio-lyric-highlight) 48%, var(--zf-audio-lyric-inactive))
      var(--zf-audio-word-fill),
    var(--zf-audio-lyric-inactive) calc(var(--zf-audio-word-fill) + 8%)
  );
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
.zf-audio-dock-lyrics--scrolling {
  text-overflow: clip;
  mask-image: linear-gradient(
    to right,
    transparent,
    black var(--zf-lyric-fade-start),
    black calc(100% - var(--zf-lyric-fade-end)),
    transparent
  );
}
@media (max-width: 700px) {
  .zf-audio-dock-lyrics {
    font-size: 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .zf-audio-dock-lyrics {
    white-space: normal;
    max-height: 54px;
    overflow-y: auto;
  }
  .zf-audio-dock-lyrics__track {
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
</style>
