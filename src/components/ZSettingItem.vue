<template>
  <div
    class="zf-setting-item"
    data-setting-item
    :class="{
      'zf-setting-item--clickable': clickable,
      'zf-setting-item--compact': compact,
    }"
    :role="clickable ? 'button' : undefined"
    :tabindex="clickable ? 0 : undefined"
    @keydown="handleKeydown"
  >
    <div v-if="$slots.icon" class="zf-setting-item__icon">
      <slot name="icon" />
    </div>
    <div class="zf-setting-item__body">
      <div v-if="$slots.title" class="zf-setting-item__title" data-setting-item-title>
        <slot name="title" />
      </div>
      <div v-if="$slots.description" class="zf-setting-item__desc">
        <slot name="description" />
      </div>
    </div>
    <div v-if="$slots.action || $slots.default" class="zf-setting-item__action">
      <slot name="action" />
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    clickable?: boolean
    compact?: boolean
  }>(),
  {
    clickable: false,
    compact: false,
  }
)

function handleKeydown(e: KeyboardEvent) {
  if (!props.clickable) return
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    ;(e.currentTarget as HTMLElement)?.click()
  }
}
</script>

<style scoped>
.zf-setting-item {
  @apply flex items-center justify-between gap-3 rounded-zf-md bg-zf-tile p-3 transition-colors;
}

.zf-setting-item--compact {
  @apply gap-2 p-2.5;
}

.zf-setting-item--clickable {
  @apply cursor-pointer hover:bg-zf-hover;
}

.zf-setting-item--clickable:focus-visible {
  @apply outline outline-2 outline-offset-2 outline-zp;
}

.zf-setting-item__icon {
  @apply flex shrink-0 items-center;
}

.zf-setting-item__body {
  @apply flex min-w-0 flex-1 flex-col gap-0.5;
}

.zf-setting-item__title {
  @apply text-sm font-medium text-primary;
}

.zf-setting-item__desc {
  @apply text-xs leading-5 text-secondary;
}

.zf-setting-item__action {
  @apply flex shrink-0 items-center gap-2;
}
</style>
