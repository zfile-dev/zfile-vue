<template>
  <div class="zf-audio-cover">
    <img v-if="url" :src="url" :alt="alt" draggable="false" />
    <svg
      v-else
      class="zf-audio-cover__placeholder"
      viewBox="0 0 120 120"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="120" height="120" fill="var(--zf-cover-sky)" />
      <circle cx="65" cy="45" r="23" fill="var(--zf-audio-accent)" />
      <path
        d="M-8 100V74c13 0 20-4 29-15 10-13 17-19 27-17 11 1 17 16 27 18 10 3 17-6 27-14 8-7 16-10 26-10v64Z"
        fill="var(--zf-cover-ridge)"
      />
      <path
        d="M-8 120V79c12 0 23-2 32-12 9-10 15-17 24-16 11 2 17 16 27 19 11 3 19-6 30-15 9-7 16-10 23-10v75Z"
        fill="var(--zf-audio-surface)"
      />
      <g fill="none" stroke="var(--zf-audio-accent-text)" stroke-width="2" stroke-linecap="round">
        <path d="M-5 87c17 0 26-5 35-14s13-15 19-14c10 2 16 16 27 19 13 3 23-7 33-15l15-10" />
        <path d="M1 96c16-1 27-7 36-16l9-9m17 4c5 6 9 10 15 11 15 3 26-8 37-17" opacity=".6" />
      </g>
    </svg>
  </div>
</template>

<script setup lang="ts">
defineProps<{ url?: string; alt: string }>()
</script>

<style scoped>
.zf-audio-cover {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: var(--zf-audio-selection);
}
.zf-audio-cover img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.zf-audio-cover__placeholder {
  width: 100%;
  height: 100%;
  display: block;
  --zf-cover-sky: color-mix(in srgb, var(--zf-audio-accent) 16%, var(--zf-audio-surface));
  --zf-cover-ridge: color-mix(in srgb, var(--zf-audio-accent) 52%, var(--zf-audio-surface));
}
</style>
