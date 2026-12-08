<template>
  <section
    ref="lyricsRef"
    class="zf-audio-lyrics-panel"
    tabindex="-1"
    aria-label="歌词"
    data-testid="audio-lyrics"
  >
    <div
      v-if="
        hasTranslation ||
        (store.currentLyrics && store.currentLyrics.lines.length > 0 && !store.currentLyrics.synced)
      "
      class="zf-audio-lyrics-panel__tools"
    >
      <button
        v-if="hasTranslation"
        type="button"
        class="zf-audio-lyrics-panel__trans"
        :aria-pressed="store.showLyricsTranslation"
        :title="store.showLyricsTranslation ? '隐藏译文' : '显示双语译文'"
        aria-label="切换双语译文"
        data-testid="audio-toggle-translation"
        @click="store.toggleLyricsTranslation()"
      >
        译
      </button>
      <span
        v-if="
          store.currentLyrics && store.currentLyrics.lines.length > 0 && !store.currentLyrics.synced
        "
        class="zf-audio-lyrics-panel__badge"
        >未同步</span
      >
    </div>
    <LyricsScroller
      v-if="store.currentLyrics && store.currentLyrics.lines.length > 0"
      :lyrics="store.currentLyrics.lines"
      :active-index="activeIndex"
      :synced="store.currentLyrics.synced"
      :show-translation="store.showLyricsTranslation"
      @seek="seek"
    />
    <div v-else class="zf-audio-lyrics-panel__empty" role="status">
      <i-mdi-loading v-if="store.isLyricsLoading" class="h-7 w-7 animate-spin" /><ZIllustration
        v-else
        name="lyrics"
      />
      <p>{{ store.isLyricsLoading ? '正在读取歌词…' : '暂无歌词' }}</p>
      <p v-if="!store.isLyricsLoading" class="zf-audio-lyrics-panel__empty-hint">
        音频没有内嵌歌词，同目录也没有同名 .lrc 文件
      </p>
      <div v-if="store.isLyricsLoading" class="zf-audio-lyrics-panel__loading" aria-hidden="true">
        <i /><i /><i />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import LyricsScroller from '~/components/file/preview/audio-player/LyricsScroller.vue'
import ZIllustration from '~/components/ZIllustration.vue'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'
import useCurrentLyricLine from '~/composables/audio/useCurrentLyricLine'
const { store, lyricsRef, seek } = useAudioPresentation()
const { activeIndex } = useCurrentLyricLine()
const hasTranslation = computed(() =>
  Boolean(store.currentLyrics?.lines.some((line) => line.translation))
)
</script>

<style scoped>
.zf-audio-lyrics-panel {
  --lyrics-font-size: clamp(18px, 1.25vw, 22px);
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
  flex: 1;
  outline: none;
}
.zf-audio-lyrics-panel__tools {
  position: absolute;
  top: 6px;
  right: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 6px;
}
.zf-audio-lyrics-panel__trans,
.zf-audio-lyrics-panel__badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  white-space: nowrap;
  border: 1px solid var(--zf-audio-line);
  background: var(--zf-audio-surface);
  box-shadow: 0 2px 6px rgb(0 0 0 / 0.06);
}
.zf-audio-lyrics-panel__badge {
  color: var(--zf-audio-muted);
  pointer-events: none;
}
.zf-audio-lyrics-panel__trans {
  min-width: 30px;
  padding: 5px 10px;
  color: var(--zf-audio-muted);
  cursor: pointer;
  transition:
    background-color 160ms ease,
    color 160ms ease,
    border-color 160ms ease;
}
.zf-audio-lyrics-panel__trans[aria-pressed='true'] {
  color: var(--zf-audio-accent-text);
  background: var(--zf-audio-selection);
  border-color: color-mix(in srgb, var(--zf-audio-accent) 32%, transparent);
}
.zf-audio-lyrics-panel__trans:hover {
  background: var(--zf-audio-hover);
}
.zf-audio-lyrics-panel__trans:focus-visible {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: 3px;
}
.zf-audio-lyrics-panel__loading {
  display: flex;
  flex-direction: column;
  gap: 18px;
  width: 75%;
  max-width: 280px;
}
.zf-audio-lyrics-panel__loading i {
  height: 9px;
  border-radius: 4px;
  background: var(--zf-audio-selection);
  animation: zf-audio-lyric-loading 1.5s ease-in-out infinite;
}
.zf-audio-lyrics-panel__loading i:nth-child(2) {
  width: 84%;
  animation-delay: 100ms;
}
.zf-audio-lyrics-panel__loading i:nth-child(3) {
  width: 64%;
  animation-delay: 200ms;
}
@keyframes zf-audio-lyric-loading {
  0%,
  100% {
    opacity: 0.65;
  }
  50% {
    opacity: 1;
  }
}
.zf-audio-lyrics-panel__empty {
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 0;
  color: var(--zf-audio-muted);
  gap: 19px;
}
.zf-audio-lyrics-panel__empty {
  --zf-illustration-paper-color: var(--zf-audio-surface);
}
.zf-audio-lyrics-panel__empty p {
  font-size: 17px;
}
.zf-audio-lyrics-panel__empty p.zf-audio-lyrics-panel__empty-hint {
  margin-top: -12px;
  font-size: 13px;
  opacity: 0.8;
}
@media (max-width: 700px) {
  .zf-audio-lyrics-panel {
    --lyrics-font-size: 16px;
  }
  .zf-audio-lyrics-panel__empty p {
    font-size: 15px;
  }
}
</style>
