<template>
  <div class="zf-admin-status-card" data-setting-item>
    <span class="zf-admin-status-card__icon" aria-hidden="true">
      <component :is="icon" class="h-5 w-5" />
    </span>
    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <AdminPageHeader v-if="pageHeading" :title="title" :pro="pro" data-setting-item-title />
        <span
          v-else
          class="text-[15px] font-semibold leading-6 text-primary"
          data-setting-item-title
        >
          {{ title }}
        </span>
        <span
          class="zf-admin-status-card__status"
          :class="`zf-admin-status-card__status--${tone}`"
          data-testid="admin-status-card-status"
        >
          <span class="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true"></span>
          {{ statusText }}
        </span>
      </div>
      <div v-if="$slots.description" class="mt-0.5 text-sm text-secondary">
        <slot name="description"></slot>
      </div>
    </div>
    <div v-if="$slots.action" class="shrink-0">
      <slot name="action"></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import AdminPageHeader from './AdminPageHeader.vue'

withDefaults(
  defineProps<{
    title: string
    pageHeading?: boolean
    pro?: boolean
    statusText: string
    icon: Component
    tone?: 'neutral' | 'success' | 'warning' | 'danger'
  }>(),
  {
    tone: 'neutral',
  }
)
</script>

<style scoped>
.zf-admin-status-card {
  @apply flex items-center gap-4 rounded-zf-xl border border-zf-edge bg-surface px-5 py-4 shadow-zf-card max-sm:px-4;
}

.zf-admin-status-card__icon {
  @apply flex h-10 w-10 shrink-0 items-center justify-center rounded-zf-md bg-zp/10 text-zp;
}

.zf-admin-status-card__status {
  @apply inline-flex items-center gap-1.5 rounded-full px-2.5 text-xs font-medium leading-5;
}

.zf-admin-status-card__status--neutral {
  @apply bg-zf-tile text-secondary;
}

.zf-admin-status-card__status--success {
  @apply bg-success/10 text-success;
}

.zf-admin-status-card__status--warning {
  @apply bg-warning/10 text-warning;
}

.zf-admin-status-card__status--danger {
  @apply bg-danger/10 text-danger;
}
</style>
