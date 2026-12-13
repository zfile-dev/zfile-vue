<template>
  <div class="zf-dialog-header">
    <div v-if="icon || $slots.icon" class="zf-icon-tile zf-icon-tile--md" :class="toneClass">
      <slot name="icon">
        <component :is="icon" class="h-5 w-5" aria-hidden="true" />
      </slot>
    </div>
    <div class="min-w-0">
      <div class="zf-dialog-header__title">
        <slot name="title">{{ title }}</slot>
      </div>
      <div v-if="subtitle || $slots.subtitle" class="zf-dialog-header__subtitle">
        <slot name="subtitle">{{ subtitle }}</slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { DialogIconTone } from './types'

const props = withDefaults(
  defineProps<{
    title?: string
    subtitle?: string
    icon?: Component
    tone?: DialogIconTone
  }>(),
  {
    title: '',
    subtitle: '',
    icon: undefined,
    tone: 'primary',
  }
)

const toneClass = computed(() => `zf-icon-tile--${props.tone}`)
</script>

<style scoped>
.zf-dialog-header {
  @apply flex min-w-0 items-center gap-3;
}

.zf-dialog-header__title {
  @apply line-clamp-2 break-words text-lg font-semibold leading-6 text-primary;
}

.zf-dialog-header__subtitle {
  @apply mt-0.5 whitespace-normal text-xs leading-5 text-secondary;
}
</style>
