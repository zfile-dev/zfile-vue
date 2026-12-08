<template>
  <section
    class="zf-audio-appearance"
    :class="{ 'zf-audio-appearance--dock': !expanded }"
    role="dialog"
    aria-label="播放器外观"
    data-testid="audio-appearance"
  >
    <h2>播放器外观</h2>
    <div class="zf-audio-appearance__content">
      <div class="zf-audio-appearance__themes" role="group" aria-label="主题">
        <button
          v-for="mode in modes"
          :key="mode.value"
          type="button"
          :aria-pressed="themeMode === mode.value"
          @click="themeMode = mode.value"
        >
          <i-mdi-weather-night v-if="mode.value === 'night'" class="h-5 w-5 shrink-0" />
          <i-mdi-white-balance-sunny v-else-if="mode.value === 'day'" class="h-5 w-5 shrink-0" />
          <i-mdi-palette-outline v-else class="h-5 w-5 shrink-0" />
          <span class="zf-audio-appearance__theme-copy"
            ><strong>{{ mode.name }}</strong
            ><small>{{ mode.description }}</small></span
          >
          <i-mdi-check v-if="themeMode === mode.value" class="ml-auto h-4 w-4 shrink-0" />
        </button>
      </div>
      <p v-if="themeMode === 'album'" class="zf-audio-appearance__status" role="status">
        {{
          paletteError ||
          (paletteLoading
            ? '正在读取封面颜色…'
            : store.currentMetadata?.coverBlobUrl
              ? '使用当前封面配色'
              : '当前歌曲使用默认配色')
        }}
      </p>
      <template v-if="expanded">
        <h3>唱片样式</h3>
        <div class="zf-audio-appearance__records" role="group" aria-label="唱片样式">
          <button
            v-for="record in records"
            :key="record.value"
            type="button"
            :aria-pressed="recordStyle === record.value"
            @click="recordStyle = record.value"
          >
            <div class="zf-audio-appearance__preview">
              <AudioRecord
                :record-style="record.value"
                :cover="store.currentMetadata?.coverBlobUrl"
                :title="title"
                preview
              />
            </div>
            <span>{{ record.name }}</span>
          </button>
        </div>
      </template>
    </div>
  </section>
</template>

<script setup lang="ts">
import AudioRecord from '~/components/file/preview/audio-player/ui/AudioRecord.vue'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'
import type { AudioRecordStyle, AudioThemeMode } from '~/types/audio-player-appearance'
const { store, expanded, title, themeMode, recordStyle, paletteError, paletteLoading } =
  useAudioPresentation()
const modes: Array<{ value: AudioThemeMode; name: string; description: string }> = [
  { value: 'night', name: '夜间模式', description: '深色背景' },
  {
    value: 'day',
    name: '白天模式',
    description: '浅色背景',
  },
  { value: 'album', name: '跟随歌曲', description: '从当前专辑封面取色' },
]
const records: Array<{ value: AudioRecordStyle; name: string }> = [
  { value: 'vinyl', name: '经典黑胶' },
  { value: 'cover', name: '全幅封面' },
  { value: 'sleeve', name: '封套唱片' },
]
</script>

<style scoped>
.zf-audio-appearance {
  color: var(--zf-audio-ink);
  background: var(--zf-audio-surface);
  border: 1px solid var(--zf-audio-line);
  border-radius: 14px;
  padding: 20px 14px 12px;
  max-height: calc(100dvh - 120px);
  overflow-y: auto;
  overscroll-behavior: contain;
  box-shadow: var(--zf-audio-popover-shadow);
}
.zf-audio-appearance h2 {
  font-size: 15px;
  padding-inline: 9px;
  margin: 0 0 12px;
  font-weight: 600;
}
.zf-audio-appearance--dock {
  max-height: calc(100dvh - 176px);
}
.zf-audio-appearance h3 {
  margin: 18px 9px 8px;
  color: var(--zf-audio-muted);
  font-size: 11px;
  font-weight: 500;
}
.zf-audio-appearance__themes {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.zf-audio-appearance__themes button {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 62px;
  padding: 9px;
  text-align: left;
}
.zf-audio-appearance__theme-copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.zf-audio-appearance__theme-copy strong {
  font-size: 13px;
  font-weight: 550;
}
.zf-audio-appearance__theme-copy small {
  font-size: 11px;
  color: var(--zf-audio-muted);
}
.zf-audio-appearance button {
  border: 0;
  color: var(--zf-audio-muted);
  background: transparent;
  border-radius: var(--zf-radius-md);
  cursor: pointer;
  font-size: 11px;
}
.zf-audio-appearance .zf-audio-appearance__themes button {
  padding: 9px;
  color: var(--zf-audio-ink);
}
.zf-audio-appearance button:hover {
  background: var(--zf-audio-hover);
}
.zf-audio-appearance button[aria-pressed='true'] {
  color: var(--zf-audio-accent-text);
  background: var(--zf-audio-selection);
}
.zf-audio-appearance__themes svg {
  color: var(--zf-audio-accent-text);
}
.zf-audio-appearance button:focus-visible {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: 2px;
}
.zf-audio-appearance__records {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.zf-audio-appearance__records button {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 112px;
  padding: 12px 5px;
}
.zf-audio-appearance__preview {
  height: 66px;
  display: grid;
  place-items: center;
}
.zf-audio-appearance__status {
  color: var(--zf-audio-muted);
  font-size: 11px;
  line-height: 1.6;
  margin: 0;
  padding: 8px 9px 2px;
}
@media (max-width: 700px) {
  .zf-audio-appearance {
    max-height: calc(100dvh - 84px);
  }
  .zf-audio-appearance--dock {
    max-height: calc(100dvh - 158px - env(safe-area-inset-bottom));
  }
}
</style>
