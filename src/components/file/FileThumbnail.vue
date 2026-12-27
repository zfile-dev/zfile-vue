<template>
  <span
    v-if="src && !failed"
    ref="rootRef"
    v-bind="$attrs"
    class="zf-file-thumb"
    :class="{ 'zf-file-thumb--loaded': loaded, 'zf-file-thumb--generating': generating && !loaded }"
    :aria-busy="generating && !loaded ? 'true' : undefined"
  >
    <SiteFileIcon v-if="!loaded" :file-name="fileName" :name="name" class="zf-file-thumb__icon" />
    <span
      v-if="generating && !loaded"
      class="zf-file-thumb__shimmer zf-shimmer"
      aria-hidden="true"
    ></span>
    <span v-if="generating && !loaded" class="zf-file-thumb__spinner" aria-hidden="true"></span>
    <img
      ref="imageRef"
      class="zf-file-thumb__img"
      alt=""
      decoding="async"
      draggable="false"
      @load="handleLoad"
      @error="handleError"
    />
  </span>
  <SiteFileIcon v-else :file-name="fileName" :name="name" v-bind="$attrs" />
</template>

<script setup lang="ts">
import useThumbnailLoader from '~/composables/file/useThumbnailLoader'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  name: string
  fileName?: string
  src?: string | null
}>()

const rootRef = ref<HTMLElement | null>(null)
const imageRef = ref<HTMLImageElement | null>(null)

const { loaded, failed, generating, handleLoad, handleError } = useThumbnailLoader(
  rootRef,
  imageRef,
  () => props.src
)
</script>

<style scoped>
:where(.zf-file-thumb) {
  @apply rounded-zf-sm;
  width: 1em;
  height: 1em;
}

.zf-file-thumb {
  @apply relative inline-block overflow-hidden;
}

.zf-file-thumb__icon {
  @apply block h-full w-full transition-opacity duration-200 motion-reduce:transition-none;
}

.zf-file-thumb--generating .zf-file-thumb__icon {
  @apply opacity-50;
}

.zf-file-thumb__shimmer {
  @apply pointer-events-none absolute inset-0;
}

.zf-file-thumb__spinner {
  @apply zf-spinner absolute bg-surface;
  right: 6%;
  bottom: 6%;
  width: max(10px, 22%);
  height: max(10px, 22%);
}

.zf-file-thumb__img {
  @apply absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-200 motion-reduce:transition-none;
}

.zf-file-thumb--loaded .zf-file-thumb__img {
  @apply opacity-100;
}
</style>
