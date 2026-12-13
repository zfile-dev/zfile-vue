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
