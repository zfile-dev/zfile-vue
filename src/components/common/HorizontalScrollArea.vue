<template>
  <div
    ref="viewport"
    class="zf-scrollbar-none scroll-px-4 overflow-x-auto"
    :class="{
      'zf-scroll-fade--left': !arrivedState.left,
      'zf-scroll-fade--right': !arrivedState.right,
    }"
  >
    <div ref="content" class="flex w-max min-w-full" :class="contentClass">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { useResizeObserver, useScroll } from '@vueuse/core'

defineProps<{ contentClass?: string }>()
const viewport = ref<HTMLElement | null>(null)
const content = ref<HTMLElement | null>(null)
const { arrivedState, measure } = useScroll(viewport)
useResizeObserver([viewport, content], measure)

defineExpose({ viewport })
</script>

<style scoped>
.zf-scroll-fade--left {
  --zf-scroll-fade-left: var(--zf-scroll-fade-size, 1.25rem);
}

.zf-scroll-fade--right {
  --zf-scroll-fade-right: var(--zf-scroll-fade-size, 1.25rem);
}

.zf-scroll-fade--left,
.zf-scroll-fade--right {
  mask-image: linear-gradient(
    to right,
    transparent,
    black var(--zf-scroll-fade-left, 0px),
    black calc(100% - var(--zf-scroll-fade-right, 0px)),
    transparent
  );
}

.zf-scroll-fade--left:focus-within,
.zf-scroll-fade--right:focus-within {
  --zf-scroll-fade-size: 0.25rem;
}
</style>
