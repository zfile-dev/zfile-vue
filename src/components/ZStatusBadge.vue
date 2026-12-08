<template>
  <component
    :is="clickable ? 'button' : 'span'"
    :type="clickable ? 'button' : undefined"
    class="zf-status-badge"
    :class="[
      `zf-status-badge--${type}`,
      `zf-status-badge--${size}`,
      { 'zf-status-badge--clickable': clickable },
    ]"
  >
    <span v-if="dot" class="zf-status-badge__dot" aria-hidden="true" />
    <slot name="icon" />
    <slot />
  </component>
</template>

<script setup lang="ts">
type BadgeType = 'success' | 'info' | 'warning' | 'danger' | 'primary' | 'neutral'
type BadgeSize = 'sm' | 'md'

withDefaults(
  defineProps<{
    type?: BadgeType
    size?: BadgeSize
    dot?: boolean
    clickable?: boolean
  }>(),
  {
    type: 'neutral',
    size: 'md',
    dot: false,
    clickable: false,
  }
)
</script>

<style scoped>
.zf-status-badge {
  @apply inline-flex select-none items-center gap-1.5 rounded-full font-medium transition-colors;
  background: var(--zb-bg);
  box-shadow: inset 0 0 0 1px var(--zb-ring);
  color: var(--zb-text);
}

.zf-status-badge--md {
  @apply px-2.5 py-1 text-xs;
}

.zf-status-badge--sm {
  @apply gap-1 px-2 py-0.5;
  font-size: 10px;
  line-height: 14px;
}

.zf-status-badge__dot {
  @apply h-1.5 w-1.5 shrink-0 rounded-full;
  background: var(--zb-dot, var(--zb-text));
}

.zf-status-badge--success {
  --zb-bg: var(--el-color-success-light-9);
  --zb-ring: rgb(var(--zf-text-success-rgb) / 0.22);
  --zb-text: rgb(var(--zf-text-success-rgb));
  --zb-dot: rgb(var(--zf-text-success-rgb));
}

.zf-status-badge--warning {
  --zb-bg: var(--el-color-warning-light-9);
  --zb-ring: rgb(var(--zf-text-warning-rgb) / 0.22);
  --zb-text: rgb(var(--zf-text-warning-rgb));
  --zb-dot: rgb(var(--zf-text-warning-rgb));
}

.zf-status-badge--danger {
  --zb-bg: var(--el-color-danger-light-9);
  --zb-ring: rgb(var(--zf-text-danger-rgb) / 0.22);
  --zb-text: rgb(var(--zf-text-danger-rgb));
  --zb-dot: rgb(var(--zf-text-danger-rgb));
}

.zf-status-badge--info {
  --zb-bg: var(--el-color-info-light-9);
  --zb-ring: rgb(var(--zf-border-rgb) / 0.7);
  --zb-text: var(--el-text-color-secondary);
  --zb-dot: var(--el-text-color-secondary);
}

.zf-status-badge--primary {
  --zb-bg: var(--el-color-primary-light-9);
  --zb-ring: rgb(var(--zf-text-zp-rgb) / 0.22);
  --zb-text: rgb(var(--zf-text-zp-rgb));
  --zb-dot: rgb(var(--zf-text-zp-rgb));
}

.zf-status-badge--neutral {
  --zb-bg: var(--zf-tile-bg);
  --zb-ring: rgb(var(--zf-border-rgb) / 0.8);
  --zb-text: var(--el-text-color-secondary);
  --zb-dot: var(--el-text-color-placeholder);
}

:global(html.dark) .zf-status-badge--success {
  --zb-ring: rgb(var(--zf-text-success-rgb) / 0.28);
}

:global(html.dark) .zf-status-badge--warning {
  --zb-ring: rgb(var(--zf-text-warning-rgb) / 0.28);
}

:global(html.dark) .zf-status-badge--danger {
  --zb-ring: rgb(var(--zf-text-danger-rgb) / 0.28);
}

:global(html.dark) .zf-status-badge--primary {
  --zb-ring: rgb(var(--zf-text-zp-rgb) / 0.28);
}
</style>
