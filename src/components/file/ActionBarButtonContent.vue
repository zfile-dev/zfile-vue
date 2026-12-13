<template>
  <div
    class="flex size-11 shrink-0 items-center justify-center rounded-zf-lg bg-zf-tile transition-colors group-hover:bg-zp/10 md:bg-page md:group-hover:bg-zp/10 dark:md:bg-zf-tile dark:md:group-hover:bg-zp/10"
    :class="[more ? 'text-zp' : 'text-primary group-hover:text-zp', { 'touch-none': draggable }]"
    :data-menu-drag-handle="draggable ? '' : undefined"
  >
    <component :is="icon" v-if="icon" class="size-5" aria-hidden="true" />
  </div>
  <span
    class="flex max-w-full items-center gap-0.5 text-3xs font-medium leading-none tracking-wide text-secondary transition-colors group-hover:text-primary md:text-xs"
  >
    <span class="min-w-0 whitespace-nowrap text-center leading-tight">{{ label }}</span>
    <IconChevronDown v-if="hasChildren" class="size-3 flex-none opacity-70" aria-hidden="true" />
  </span>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import IconChevronDown from '~icons/mdi/chevron-down'

defineProps<{
  icon?: Component
  label: string
  hasChildren?: boolean
  more?: boolean
  draggable?: boolean
}>()
</script>
