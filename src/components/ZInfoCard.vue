<template>
  <div
    class="zf-info-card"
    :class="[`zf-info-card--${type}`, `zf-info-card--${size}`, { 'is-titleless': !title }]"
    :role="resolvedRole"
    :aria-live="resolvedAriaLive"
  >
    <div class="zf-info-card__icon" aria-hidden="true">
      <slot name="icon">
        <component :is="defaultIcon" />
      </slot>
    </div>
    <div class="zf-info-card__body">
      <div v-if="title" class="zf-info-card__title">{{ title }}</div>
      <div class="zf-info-card__content">
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import IconCheckCircleSolid from '~icons/heroicons/check-circle-solid'
import IconExclamationTriangleSolid from '~icons/heroicons/exclamation-triangle-solid'
import IconXCircleSolid from '~icons/heroicons/x-circle-solid'
import IconInformationCircleSolid from '~icons/heroicons/information-circle-solid'

type CardType = 'info' | 'warning' | 'success' | 'danger'
type CardSize = 'sm' | 'md'
type AriaRole = 'alert' | 'status' | 'note'
type AriaLive = 'assertive' | 'polite' | 'off'

const props = withDefaults(
  defineProps<{
    title?: string
    type?: CardType
    size?: CardSize
    ariaRole?: AriaRole
    ariaLive?: AriaLive
  }>(),
  {
    title: '',
    type: 'info',
    size: 'md',
    ariaRole: undefined,
    ariaLive: undefined,
  }
)

const defaultIcon = computed(() => {
  switch (props.type) {
    case 'success':
      return IconCheckCircleSolid
    case 'warning':
      return IconExclamationTriangleSolid
    case 'danger':
      return IconXCircleSolid
    case 'info':
    default:
      return IconInformationCircleSolid
  }
})

const resolvedRole = computed<AriaRole>(() => {
  if (props.ariaRole) return props.ariaRole
  return props.type === 'warning' || props.type === 'danger' ? 'alert' : 'status'
})

const resolvedAriaLive = computed<AriaLive>(() => {
  if (props.ariaLive) return props.ariaLive
  return props.type === 'danger' ? 'assertive' : 'polite'
})
</script>

<style scoped>
.zf-info-card {
  @apply flex items-start gap-3 border bg-surface;
}

.zf-info-card--md {
  @apply rounded-zf-lg p-4 shadow-sm;
}

.zf-info-card--sm {
  @apply rounded-zf-md p-3;
}

.zf-info-card.is-titleless {
  @apply items-center;
}

.zf-info-card__icon {
  @apply flex h-5 w-5 shrink-0 items-center justify-center;
  font-size: 18px;
}

.zf-info-card--md .zf-info-card__icon {
  @apply mt-0.5;
}

.zf-info-card.is-titleless .zf-info-card__icon {
  @apply mt-0;
}

.zf-info-card__body {
  @apply min-w-0 flex-1;
}

.zf-info-card__title {
  @apply text-sm font-semibold text-regular;
}

.zf-info-card__content {
  @apply text-xs leading-5 text-secondary;
  overflow-wrap: anywhere;
}

.zf-info-card--md .zf-info-card__title + .zf-info-card__content {
  @apply mt-1;
}

.zf-info-card.is-titleless .zf-info-card__content {
  @apply text-sm leading-5 text-regular;
}

.zf-info-card--info {
  @apply border-zp/20 bg-zp/5;
}
.zf-info-card--info .zf-info-card__icon,
.zf-info-card--info .zf-info-card__title {
  @apply text-zp;
}

.zf-info-card--warning {
  @apply bg-warning-soft;
  border-color: var(--el-color-warning-light-7);
}
.zf-info-card--warning .zf-info-card__icon,
.zf-info-card--warning .zf-info-card__title {
  @apply text-warning;
}

.zf-info-card--success {
  @apply bg-success-soft;
  border-color: var(--el-color-success-light-7);
}
.zf-info-card--success .zf-info-card__icon,
.zf-info-card--success .zf-info-card__title {
  @apply text-success;
}

.zf-info-card--danger {
  @apply bg-danger-soft;
  border-color: var(--el-color-danger-light-7);
}
.zf-info-card--danger .zf-info-card__icon,
.zf-info-card--danger .zf-info-card__title {
  @apply text-danger;
}

html.dark .zf-info-card__content {
  @apply text-regular;
}
</style>
