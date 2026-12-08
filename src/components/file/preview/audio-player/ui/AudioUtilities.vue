<template>
  <div class="zf-audio-utilities">
    <AudioVolume v-if="store.canControlVolume" />
    <button
      type="button"
      class="zf-audio-utilities__speed"
      :aria-label="`切换播放速度，当前${store.playbackRate}倍`"
      data-testid="audio-cycle-speed"
      @click="cycleSpeed"
    >
      {{ store.playbackRate }}×
    </button>
  </div>
</template>

<script setup lang="ts">
import AudioVolume from '~/components/file/preview/audio-player/ui/AudioVolume.vue'
import { useAudioPresentation } from '~/composables/audio/useAudioPresentation'
const { store, cycleSpeed } = useAudioPresentation()
</script>

<style scoped>
.zf-audio-utilities {
  display: flex;
  align-items: center;
  gap: 8px;
}
.zf-audio-utilities__speed {
  color: var(--zf-audio-muted);
  background: transparent;
  border: none;
  font-size: 12px;
  min-width: 36px;
  cursor: pointer;
  min-height: 34px;
  padding: 2px 4px;
  border-radius: 5px;
}
.zf-audio-utilities__speed:focus-visible {
  outline: 2px solid var(--zf-audio-accent);
  outline-offset: 3px;
}
@media (max-width: 700px) {
  .zf-audio-utilities {
    display: none;
  }
}
</style>
