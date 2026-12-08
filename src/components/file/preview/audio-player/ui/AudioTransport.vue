<template>
  <div class="zf-audio-transport" :class="`zf-audio-transport--${variant}`">
    <div class="zf-audio-transport__cell zf-audio-transport__mode">
      <AudioButton
        plain-on-mobile
        :aria-label="`切换播放模式，当前${modeLabel}`"
        :title="modeLabel"
        :data-active="store.playMode !== 'sequential'"
        @click="store.cyclePlayMode()"
      >
        <i-mdi-playlist-play v-if="store.playMode === 'sequential'" class="h-5 w-5" />
        <i-mdi-repeat-once v-else-if="store.playMode === 'single'" class="h-5 w-5" />
        <i-mdi-shuffle-variant v-else class="h-5 w-5" />
      </AudioButton>
      <span v-if="variant === 'full'" class="zf-audio-transport__caption">{{ modeLabel }}</span>
    </div>
    <div class="zf-audio-transport__cell zf-audio-transport__skip">
      <AudioButton aria-label="上一首" title="上一首" @click="store.playPrev()"
        ><i-mdi-skip-previous class="zf-audio-transport__skip-icon"
      /></AudioButton>
    </div>
    <div class="zf-audio-transport__cell">
      <AudioButton
        play
        :plain-on-mobile="variant === 'dock'"
        :size="variant === 'full' ? 'large' : 'small'"
        :aria-label="store.isPlaying ? '暂停播放' : '开始播放'"
        :aria-pressed="store.isPlaying"
        data-testid="audio-toggle-play"
        @click="togglePlay"
      >
        <i-mdi-loading
          v-if="store.isBuffering"
          class="zf-audio-transport__play-icon animate-spin"
        />
        <i-mdi-pause v-else-if="store.isPlaying" class="zf-audio-transport__play-icon" />
        <i-mdi-play v-else class="zf-audio-transport__play-icon" />
      </AudioButton>
      <button
        v-if="variant === 'full'"
        type="button"
        class="zf-audio-transport__caption zf-audio-transport__speed"
        :aria-label="`切换播放速度，当前${store.playbackRate}倍`"
        @click="cycleSpeed"
      >
        {{ store.playbackRate }}×
      </button>
    </div>
    <div class="zf-audio-transport__cell zf-audio-transport__skip">
      <AudioButton aria-label="下一首" title="下一首" @click="store.playNext()"
        ><i-mdi-skip-next class="zf-audio-transport__skip-icon"
      /></AudioButton>
    </div>
    <div class="zf-audio-transport__cell zf-audio-transport__repeat">
      <AudioButton
        plain-on-mobile
        :aria-label="store.isListLoop ? '关闭列表循环' : '开启列表循环'"
        :title="store.isListLoop ? '列表循环' : '播放一遍'"
        :aria-pressed="store.isListLoop"
        :data-active="store.isListLoop"
        @click="store.toggleListLoop()"
        ><i-mdi-repeat class="h-5 w-5"
      /></AudioButton>
      <span v-if="variant === 'full'" class="zf-audio-transport__caption">{{
        store.isListLoop ? '列表循环' : '播放一遍'
      }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import AudioButton from '~/components/file/preview/audio-player/ui/AudioButton.vue'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'
defineProps<{ variant: 'full' | 'dock' }>()
const { store, togglePlay, modeLabel, cycleSpeed } = useAudioPresentation()
</script>

<style scoped>
.zf-audio-transport {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}
.zf-audio-transport__cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 34px;
}
.zf-audio-transport__caption {
  display: none;
  color: var(--zf-audio-muted);
  font-size: 10px;
  white-space: nowrap;
  line-height: 20px;
  margin-top: 9px;
}
.zf-audio-transport__speed {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0 8px;
  border-radius: var(--zf-radius-sm);
}
.zf-audio-transport__speed:focus-visible {
  outline: 2px solid var(--zf-audio-accent);
}
.zf-audio-transport--full {
  gap: 16px;
}
.zf-audio-transport--full .zf-audio-transport__cell {
  min-height: 48px;
}
.zf-audio-transport__skip-icon {
  width: 21px;
  height: 21px;
}
.zf-audio-transport__play-icon {
  width: 20px;
  height: 20px;
}
.zf-audio-transport--full .zf-audio-transport__skip-icon,
.zf-audio-transport--full .zf-audio-transport__play-icon {
  width: 24px;
  height: 24px;
}
@media (max-width: 700px) {
  .zf-audio-transport--full {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) 68px minmax(0, 1fr) minmax(0, 1fr);
    width: 100%;
    gap: 0;
  }
  .zf-audio-transport--full .zf-audio-transport__cell {
    display: grid;
    grid-template-rows: 68px 44px;
    justify-items: center;
    align-items: center;
    row-gap: 0;
  }
  .zf-audio-transport--full .zf-audio-transport__caption {
    display: block;
    margin-top: 0;
  }
  .zf-audio-transport--full .zf-audio-transport__skip-icon {
    width: 28px;
    height: 28px;
  }
  .zf-audio-transport--dock {
    display: flex;
  }
  .zf-audio-transport--dock .zf-audio-transport__mode,
  .zf-audio-transport--dock .zf-audio-transport__skip,
  .zf-audio-transport--dock .zf-audio-transport__repeat {
    display: none;
  }
  .zf-audio-transport--dock .zf-audio-transport__cell {
    min-height: 44px;
  }
}
@media (min-width: 701px) and (max-width: 1100px) {
  .zf-audio-transport {
    gap: 3px;
  }
  .zf-audio-transport--full {
    gap: 12px;
  }
}
</style>
