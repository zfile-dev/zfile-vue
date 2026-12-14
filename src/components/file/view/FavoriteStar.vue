<template>
  <button
    type="button"
    class="zf-btn-action zf-favorite-star"
    :class="{ 'is-favorited': favorited }"
    :title="favorited ? '取消收藏' : '收藏'"
    :aria-label="favorited ? '取消收藏' : '收藏'"
    @mousedown.stop
    @dblclick.stop
    @click="onClick"
  >
    <IconStar v-if="favorited" />
    <IconStarOutline v-else />
  </button>
</template>

<script setup lang="ts">
import IconStar from '~icons/mdi/star'
import IconStarOutline from '~icons/mdi/star-outline'

defineProps<{
  favorited?: boolean
}>()

const emit = defineEmits<{
  toggle: []
}>()

const onClick = (event: MouseEvent) => {
  event.stopPropagation()
  emit('toggle')
}
</script>

<style scoped lang="scss">
.zf-favorite-star {
  @apply inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-secondary transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;

  svg {
    @apply h-4 w-4;
  }

  &:hover {
    @apply bg-zf-hover text-zf-favorite-hover;
  }

  &.is-favorited {
    @apply text-zf-favorite;
  }
}
</style>
