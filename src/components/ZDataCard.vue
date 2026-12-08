<template>
  <component
    :is="tag"
    class="zf-data-card"
    :class="[
      `zf-data-card--${padding}`,
      rounded !== 'md' ? `zf-data-card--rounded-${rounded}` : '',
      {
        'zf-data-card--interactive': interactive,
        'zf-data-card--clickable': clickable,
      },
    ]"
    :type="tag === 'button' ? 'button' : undefined"
    :role="clickable && !isNativeInteractive ? 'button' : undefined"
    :tabindex="clickable && !isNativeInteractive ? 0 : undefined"
    @keydown="handleKeydown"
  >
    <div v-if="$slots.header" class="zf-data-card__header">
      <slot name="header" />
    </div>
    <div class="zf-data-card__body">
      <slot />
    </div>
    <div v-if="$slots.footer" class="zf-data-card__footer">
      <slot name="footer" />
    </div>
  </component>
</template>

<script setup lang="ts">
import { computed } from 'vue'

type CardPadding = 'sm' | 'md' | 'lg'
type CardRounded = 'md' | 'lg' | 'xl'
type CardTag = 'div' | 'li' | 'button' | 'a' | 'section' | 'article'

const props = withDefaults(
  defineProps<{
    tag?: CardTag
    padding?: CardPadding
    rounded?: CardRounded
    interactive?: boolean
    clickable?: boolean
  }>(),
  {
    tag: 'div',
    padding: 'md',
    rounded: 'md',
    interactive: false,
    clickable: false,
  }
)

const isNativeInteractive = computed(() => props.tag === 'button' || props.tag === 'a')

function handleKeydown(e: KeyboardEvent) {
  if (!props.clickable || isNativeInteractive.value) return
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    ;(e.currentTarget as HTMLElement)?.click()
  }
}
</script>

<style scoped>
.zf-data-card {
  @apply relative flex flex-col rounded-zf-md border border-zf-edge bg-surface shadow-zf-card transition-[border-color,box-shadow] duration-200 ease-out;
}

.zf-data-card--sm {
  @apply p-3;
}

.zf-data-card--md {
  @apply p-4;
}

.zf-data-card--lg {
  @apply p-5;
}

.zf-data-card--rounded-lg {
  @apply rounded-zf-lg;
}

.zf-data-card--rounded-xl {
  @apply rounded-zf-xl;
}

.zf-data-card--interactive:hover,
.zf-data-card--clickable:hover {
  @apply border-zp/40 shadow-zf-card-hover;
}

.zf-data-card--clickable {
  @apply cursor-pointer;
}

.zf-data-card__header {
  @apply mb-3 flex items-center justify-between gap-2;
}

.zf-data-card--sm .zf-data-card__header {
  @apply mb-2;
}

.zf-data-card__body {
  @apply min-w-0 flex-1;
}

.zf-data-card__footer {
  @apply mt-3 flex items-center justify-between gap-2 border-t border-border-light pt-3;
}

.zf-data-card--sm .zf-data-card__footer {
  @apply mt-2 pt-2;
}
</style>
