<template>
  <div
    class="zf-audio-record"
    :data-record-style="recordStyle"
    :class="{ 'zf-audio-record--preview': preview }"
  >
    <div
      v-if="cover && !preview && recordStyle !== 'vinyl'"
      class="zf-audio-record__glow"
      :style="{ backgroundImage: `url(${cover})` }"
      aria-hidden="true"
    />
    <figure
      class="zf-audio-record__disc"
      :style="{ animationPlayState: playing && !preview ? 'running' : 'paused' }"
    >
      <div class="zf-audio-record__label"><AudioCover :url="cover" :alt="title" /></div>
      <span class="zf-audio-record__hole" />
    </figure>
    <div v-if="recordStyle === 'sleeve'" class="zf-audio-record__sleeve">
      <AudioCover :url="cover" :alt="title" />
    </div>
  </div>
</template>

<script setup lang="ts">
import AudioCover from '~/components/file/preview/audio-player/ui/AudioCover.vue'
import type { AudioRecordStyle } from '~/types/audio-player-appearance'
defineProps<{
  recordStyle: AudioRecordStyle
  cover?: string
  title: string
  playing?: boolean
  preview?: boolean
}>()
</script>

<style scoped>
.zf-audio-record {
  --zf-audio-vinyl: #151517;
  --zf-audio-groove: #303036;
  --zf-audio-groove-deep: #0f0f11;
  --zf-audio-record-edge: #27272b;
  --zf-audio-label-edge: #0c0c0e;
  --zf-audio-hole: var(--zf-audio-bg);
  --zf-audio-hole-rim: #a1a1aa;
  --zf-audio-record-glint-warm: rgb(255 255 255 / 0.1);
  --zf-audio-record-glint-cool: rgb(255 255 255 / 0.06);
  position: relative;
  width: min(380px, calc(100dvh - 320px), 100%);
  max-width: 100%;
  aspect-ratio: 1;
  flex-shrink: 0;
  margin: 0 auto;
}
.zf-audio-record__glow {
  position: absolute;
  inset: 14px 8px -14px;
  border-radius: 50%;
  background-size: cover;
  background-position: center;
  filter: blur(26px) opacity(0.5);
  transform: scale(0.94);
  pointer-events: none;
}
[data-record-style='sleeve'] .zf-audio-record__glow {
  inset: 12% 22% 10% 0;
  border-radius: var(--zf-radius-md);
}
.zf-audio-record__disc {
  margin: 0;
  width: 100%;
  height: 100%;
  border-radius: 50%;
  overflow: hidden;
  position: relative;
  background: repeating-radial-gradient(
    circle at center,
    var(--zf-audio-vinyl) 0 2px,
    var(--zf-audio-groove) 3px,
    var(--zf-audio-groove-deep) 4px
  );
  box-shadow:
    0 23px 44px rgb(0 0 0 / 0.3),
    inset 0 0 0 10px var(--zf-audio-record-edge),
    0 0 0 1px rgb(255 255 255 / 0.06);
  @apply animate-spin motion-reduce:animate-none;
  animation-duration: 42s;
}
.zf-audio-record:not([data-record-style='cover']) .zf-audio-record__disc {
  outline: 1px solid color-mix(in srgb, var(--zf-audio-muted) 55%, var(--zf-audio-record-edge));
  outline-offset: -1px;
}
.zf-audio-record__disc::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: conic-gradient(
    from 40deg,
    transparent 0deg,
    var(--zf-audio-record-glint-warm) 52deg,
    transparent 110deg,
    transparent 180deg,
    var(--zf-audio-record-glint-cool) 236deg,
    transparent 282deg
  );
  pointer-events: none;
}
.zf-audio-record__label {
  position: absolute;
  inset: 23%;
  border-radius: 50%;
  overflow: hidden;
  box-shadow: 0 0 0 4px var(--zf-audio-label-edge);
}
.zf-audio-record__hole {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 13px;
  height: 13px;
  transform: translate(-50%, -50%);
  background: var(--zf-audio-hole);
  border-radius: 50%;
  z-index: 2;
  border: 3px solid var(--zf-audio-hole-rim);
}
[data-record-style='cover'] .zf-audio-record__label {
  inset: 0;
  box-shadow: none;
}
[data-record-style='cover'] .zf-audio-record__disc {
  box-shadow: 0 22px 52px rgb(0 0 0 / 0.18);
}
[data-record-style='cover'] .zf-audio-record__hole,
[data-record-style='cover'] .zf-audio-record__disc::before {
  display: none;
}
[data-record-style='sleeve'] .zf-audio-record__disc {
  position: absolute;
  width: 82%;
  height: 82%;
  top: 9%;
  left: 19%;
}
.zf-audio-record__sleeve {
  position: absolute;
  left: 0;
  top: 9%;
  width: 76%;
  height: 76%;
  border-radius: var(--zf-radius-sm);
  overflow: hidden;
  box-shadow: 0 20px 32px rgb(0 0 0 / 0.28);
}
.zf-audio-record--preview {
  width: 66px;
}
.zf-audio-record--preview .zf-audio-record__hole {
  width: 3px;
  height: 3px;
  border-width: 0.6px;
}
.zf-audio-record--preview:not([data-record-style='cover']) .zf-audio-record__label {
  box-shadow: 0 0 0 0.8px var(--zf-audio-label-edge);
}
.zf-audio-record--preview:not([data-record-style='cover']) .zf-audio-record__disc {
  box-shadow:
    0 4.6px 8.8px rgb(0 0 0 / 0.3),
    inset 0 0 0 2px var(--zf-audio-record-edge);
}
@media (max-width: 700px) {
  .zf-audio-record:not(.zf-audio-record--preview) {
    width: min(46vw, 200px, 25dvh);
    margin: 0 auto;
  }
  .zf-audio-record:not(.zf-audio-record--preview) .zf-audio-record__hole {
    width: 9px;
    height: 9px;
    border-width: 2px;
  }
  .zf-audio-record:not(.zf-audio-record--preview):not([data-record-style='cover'])
    .zf-audio-record__label {
    box-shadow: 0 0 0 2px var(--zf-audio-label-edge);
  }
  .zf-audio-record:not(.zf-audio-record--preview):not([data-record-style='cover'])
    .zf-audio-record__disc {
    box-shadow:
      0 13px 23px rgb(0 0 0 / 0.25),
      inset 0 0 0 6px var(--zf-audio-record-edge);
  }
}
</style>
