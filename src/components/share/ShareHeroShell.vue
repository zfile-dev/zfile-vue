<template>
  <div class="zf-share-entry">
    <div class="zf-share-entry__body">
      <ShareFlight ref="flightRef" />
      <h1 class="zf-share-entry__title text-center font-semibold text-primary">{{ title }}</h1>
      <p v-if="description" class="mt-2 text-center text-sm text-regular">{{ description }}</p>
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import ShareFlight from './ShareFlight.vue'

defineProps<{ title: string; description?: string }>()
const flightRef = ref<InstanceType<typeof ShareFlight>>()
defineExpose({ pulse: () => flightRef.value?.pulse() })
</script>

<style scoped>
.zf-share-entry {
  @apply grid min-h-full place-items-center bg-surface;
  grid-template-columns: minmax(0, 1fr);
  background-image: radial-gradient(
    ellipse 480px 170px at 50% 39%,
    rgb(var(--zfile-primary-rgb) / 0.04),
    transparent
  );
  padding: 2rem 1.375rem calc(2.5rem + 5svh);
}
.zf-share-entry__body {
  width: min(100%, 496px);
  min-width: 0;
}
.zf-share-entry__title {
  font-size: 26px;
  line-height: 1.35;
  letter-spacing: 0.02em;
}
@media (max-width: 700px) {
  .zf-share-entry__title {
    font-size: 23px;
  }
  .zf-share-entry {
    padding-inline: 1.25rem;
  }
}
</style>
