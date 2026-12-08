<template>
  <div style="display: none">
    <audio ref="audioRef" preload="metadata"></audio>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import useAudioEngine from '~/composables/audio/useAudioEngine'
import useMediaSession from '~/composables/audio/useMediaSession'
import useAudioTags from '~/composables/audio/useAudioTags'

const audioRef = ref<HTMLAudioElement | null>(null)

const engine = useAudioEngine(audioRef)
useMediaSession({
  play: engine.play,
  pause: engine.pause,
  seek: engine.seek,
})
useAudioTags()

defineExpose({
  play: engine.play,
  pause: engine.pause,
  togglePlay: engine.togglePlay,
  seek: engine.seek,
})
</script>
