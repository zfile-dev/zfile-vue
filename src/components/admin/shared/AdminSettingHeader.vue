<template>
  <div
    v-if="title || $slots.title"
    class="zf-admin-setting-header flex items-center gap-3"
    :class="containerClass"
  >
    <div
      v-if="icon || $slots.icon"
      class="flex shrink-0 items-center justify-center rounded-zf-md border border-border-light p-1.5"
      :class="iconToneClass"
    >
      <slot name="icon">
        <component :is="icon" class="h-5 w-5" />
      </slot>
    </div>
    <div class="min-w-0 flex-1">
      <h3
        class="flex items-center text-primary"
        :class="size === 'sm' ? 'text-sm font-semibold' : 'text-base font-medium'"
      >
        <slot name="title">{{ title }}</slot>
        <ProBadge v-if="pro" />
      </h3>
      <p
        v-if="description || $slots.description"
        class="mt-0.5 text-secondary"
        :class="size === 'sm' ? 'text-xs' : 'text-sm'"
      >
        <slot name="description">{{ description }}</slot>
      </p>
    </div>
    <div v-if="$slots.action" class="flex min-w-0 flex-wrap items-center justify-end gap-2">
      <slot name="action"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import ProBadge from './ProBadge.vue'

type IconTone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral'

const props = withDefaults(
  defineProps<{
    title?: string
    description?: string
    icon?: Component
    iconTone?: IconTone
    containerClass?: string
    pro?: boolean
    size?: 'default' | 'sm'
  }>(),
  {
    title: '',
    description: '',
    icon: undefined,
    iconTone: 'primary',
    containerClass: '',
    pro: false,
    size: 'default',
  }
)

const iconToneClass = computed(() => ({
  'bg-zp/10 text-zp': props.iconTone === 'primary',
  'bg-success-soft text-success': props.iconTone === 'success',
  'bg-warning-soft text-warning': props.iconTone === 'warning',
  'bg-danger-soft text-danger': props.iconTone === 'danger',
  'bg-info-soft text-info': props.iconTone === 'info',
  'bg-zf-tile text-secondary': props.iconTone === 'neutral',
}))
</script>
