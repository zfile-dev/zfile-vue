<template>
  <section
    class="zf-admin-setting-group"
    :class="{ 'zf-admin-setting-group--card': variant === 'card' }"
    data-admin-search-section
  >
    <div
      v-if="title || description || $slots.description || $slots.action"
      class="zf-admin-setting-group__header"
    >
      <span
        v-if="icon && variant === 'card' && hue"
        class="zf-admin-setting-group__hue-tile zf-hue-tile"
        :class="ADMIN_HUE_CLASS[hue]"
      >
        <component :is="icon" class="h-4 w-4" aria-hidden="true" />
      </span>
      <component
        :is="icon"
        v-else-if="icon && variant === 'card'"
        class="zf-admin-setting-group__glyph"
        aria-hidden="true"
      />
      <div
        v-else-if="icon"
        class="zf-icon-tile zf-icon-tile--base zf-icon-tile--primary shadow-none"
      >
        <component :is="icon" class="h-5 w-5" aria-hidden="true" />
      </div>
      <div class="min-w-0 flex-1">
        <h2
          v-if="title"
          class="zf-admin-setting-group__title"
          :class="{ 'flex-wrap': $slots.badge }"
        >
          {{ title }}
          <ProBadge v-if="pro" />
          <slot name="badge" />
          <span v-if="changedCount" class="zf-admin-setting-group__changed">
            {{ changedCount }} 项已修改
          </span>
        </h2>
        <p v-if="description || $slots.description" class="zf-admin-setting-group__description">
          <slot name="description">{{ description }}</slot>
        </p>
      </div>
      <div v-if="$slots.action" class="zf-admin-setting-group__action">
        <slot name="action"></slot>
      </div>
    </div>
    <div
      class="zf-admin-setting-group__list"
      :class="{ 'zf-admin-setting-group__list--grid': grid }"
    >
      <slot></slot>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import type { AdminHue } from '~/types/admin/hue'
import { ADMIN_HUE_CLASS } from '~/constant/admin-hue'
import ProBadge from './ProBadge.vue'

defineProps<{
  icon?: Component
  title?: string
  description?: string
  pro?: boolean
  variant?: 'default' | 'card'
  changedCount?: number
  hue?: AdminHue
  grid?: boolean
}>()
</script>

<style scoped>
.zf-admin-setting-group__header {
  @apply mb-4 flex flex-wrap items-center gap-3;
}

.zf-admin-setting-group__title {
  @apply flex items-center gap-2 text-base font-semibold text-primary;
}

.zf-admin-setting-group__description {
  @apply mt-0.5 text-sm leading-6 text-secondary;
}

.zf-admin-setting-group__action {
  @apply flex shrink-0 items-center gap-1 self-end max-sm:w-full max-sm:justify-end;
}

.zf-admin-setting-group__list {
  @apply divide-y divide-zf-edge overflow-hidden rounded-zf-xl border border-zf-edge bg-surface shadow-zf-card;
}

.zf-admin-setting-group__changed {
  @apply rounded-full bg-zp/10 px-2 text-xs font-medium leading-5 text-zp;
}

.zf-admin-setting-group--card > .zf-admin-setting-group__header {
  @apply mb-3 items-start gap-2.5 px-1 sm:flex-nowrap;
}

.zf-admin-setting-group--card > .zf-admin-setting-group__header > .min-w-0 {
  @apply max-sm:min-w-[9rem] max-sm:basis-0;
}

.zf-admin-setting-group--card > .zf-admin-setting-group__header > .zf-admin-setting-group__action {
  @apply max-sm:ml-auto max-sm:w-auto;
}

.zf-admin-setting-group--card
  > .zf-admin-setting-group__header:not(:has(.zf-admin-setting-group__description)) {
  @apply items-center;
}

.zf-admin-setting-group__hue-tile {
  @apply flex h-8 w-8 shrink-0 items-center justify-center rounded-zf-md;
}

.zf-admin-setting-group--card
  > .zf-admin-setting-group__header:has(.zf-admin-setting-group__hue-tile) {
  @apply gap-3;
}

.zf-admin-setting-group__glyph {
  @apply mt-0.5 h-5 w-5 shrink-0 text-secondary;
}

.zf-admin-setting-group--card > .zf-admin-setting-group__list {
  @apply divide-zf-edge overflow-hidden rounded-zf-xl border-zf-edge shadow-zf-card;
}

.zf-admin-setting-group__list--grid {
  @apply grid gap-px divide-y-0 bg-zf-edge xl:grid-cols-2;
}

.zf-admin-setting-group__list--grid > :deep(*) {
  @apply min-w-0 bg-surface;
}
</style>
