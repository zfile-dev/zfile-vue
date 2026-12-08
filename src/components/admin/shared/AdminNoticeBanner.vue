<script setup lang="ts">
import { computed, type Component } from 'vue'
import ExclamationTriangleIcon from '~icons/heroicons/exclamation-triangle-solid'
import InformationCircleIcon from '~icons/heroicons/information-circle-solid'

type AdminNoticeBannerTone = 'warning' | 'info'

const props = withDefaults(
  defineProps<{
    title: string
    tone?: AdminNoticeBannerTone
    icon?: Component
  }>(),
  {
    tone: 'warning',
    icon: undefined,
  }
)

const resolvedIcon = computed<Component>(
  () => props.icon ?? (props.tone === 'warning' ? ExclamationTriangleIcon : InformationCircleIcon)
)
</script>

<template>
  <div class="zf-admin-notice" :class="`zf-admin-notice--${tone}`">
    <div class="zf-admin-notice__icon" aria-hidden="true">
      <component :is="resolvedIcon" class="h-5 w-5" />
    </div>
    <div class="min-w-0 flex-1">
      <p class="text-sm font-semibold text-primary">{{ title }}</p>
      <div class="mt-1 text-xs leading-5 text-secondary">
        <slot />
      </div>
      <div v-if="$slots.actions" class="mt-3 flex flex-wrap items-center gap-2">
        <slot name="actions" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.zf-admin-notice {
  @apply flex items-start gap-3 rounded-zf-lg border p-4 shadow-sm sm:gap-4 sm:px-5;
}

.zf-admin-notice--warning {
  @apply border-warning/30 bg-warning-soft;
}

.zf-admin-notice--info {
  @apply border-zp/20 bg-zp/5;
}

.zf-admin-notice__icon {
  @apply flex h-10 w-10 shrink-0 items-center justify-center rounded-zf-md border;
}

.zf-admin-notice--warning .zf-admin-notice__icon {
  @apply border-warning/30 bg-warning/10 text-warning;
}

.zf-admin-notice--info .zf-admin-notice__icon {
  @apply border-zp/20 bg-zp/10 text-zp;
}
</style>
