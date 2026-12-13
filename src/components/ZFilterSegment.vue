<template>
  <el-segmented
    ref="segment"
    v-model="model"
    :options="options"
    :aria-label="ariaLabel"
    :disabled="disabled"
    :class="[
      { 'zf-scroll-fade--left': !arrivedState.left, 'zf-scroll-fade--right': !arrivedState.right },
      'zf-filter-segment',
      `zf-filter-segment--${activeVariant}`,
      {
        'zf-filter-segment--soft': tone === 'soft',
        'zf-filter-segment--static': !responsive,
        'zf-filter-segment--block': block,
      },
    ]"
  >
    <template #default="{ item }">
      <span
        class="zf-filter-segment__item"
        :class="{ 'zf-filter-segment__item--with-icon': item.icon }"
        :data-segment-value="item.value"
        :data-admin-search-target="item.searchTarget"
      >
        <component :is="item.icon" v-if="item.icon" class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span v-if="item.dot" :class="['status-dot-sm', item.dot]" aria-hidden="true"></span>
        <span>{{ item.label }}</span>
        <span v-if="item.dot && item.dotLabel" class="sr-only">（{{ item.dotLabel }}）</span>
        <span v-if="item.badge !== undefined" class="zf-filter-segment__badge">
          {{ item.badge }}
        </span>
      </span>
    </template>
  </el-segmented>
</template>

<script setup lang="ts">
import type { Component } from 'vue'
import { useResizeObserver, useScroll } from '@vueuse/core'

type SegmentValue = string | number

export interface ZFilterSegmentOption {
  label: string
  value: SegmentValue
  disabled?: boolean
  icon?: Component
  dot?: string
  dotLabel?: string
  searchTarget?: string
  variant?: 'default' | 'primary' | 'success' | 'warning' | 'danger'
  badge?: string | number
}

interface Props {
  modelValue: SegmentValue
  options: ZFilterSegmentOption[]
  ariaLabel?: string
  responsive?: boolean
  disabled?: boolean
  block?: boolean
  tone?: 'solid' | 'soft'
}

const props = withDefaults(defineProps<Props>(), {
  ariaLabel: undefined,
  responsive: true,
  disabled: false,
  block: false,
  tone: 'solid',
})

const emit = defineEmits<{
  'update:modelValue': [value: SegmentValue]
  change: [value: SegmentValue]
}>()

const model = computed({
  get: () => props.modelValue,
  set: (value) => {
    emit('update:modelValue', value)
    emit('change', value)
  },
})

const segment = ref<{ $el: HTMLElement }>()
const viewport = computed(() => segment.value?.$el)
const { arrivedState, measure } = useScroll(viewport)
const revealSelection = () => {
  const el = viewport.value
  if (!el) return
  measure()
  const selected = el.querySelector<HTMLElement>('.el-segmented__item.is-selected')
  if (!selected || el.scrollWidth <= el.clientWidth) return
  const { left, right } = selected.getBoundingClientRect()
  const bounds = el.getBoundingClientRect()
  if (left < bounds.left + 12) el.scrollLeft += left - bounds.left - 12
  else if (right > bounds.right - 12) el.scrollLeft += right - bounds.right + 12
  measure()
}
useResizeObserver(viewport, revealSelection)
watch(() => [props.modelValue, props.options], revealSelection, { flush: 'post' })

const activeVariant = computed(() => {
  const current = props.options.find((option) => option.value === props.modelValue)
  return current?.variant ?? 'default'
})
</script>

<style scoped lang="scss">
.zf-filter-segment {
  @apply zf-scrollbar-none inline-flex w-full max-w-full flex-nowrap overflow-x-auto rounded-zf-lg border p-0.5;
  background-color: var(--zf-segment-track-bg);
  border-color: var(--zf-segment-track-border);

  --el-segmented-bg-color: transparent;
  --el-segmented-padding: 0;
  --el-segmented-item-hover-bg-color: transparent;
  --el-segmented-item-selected-bg-color: transparent;

  @screen sm {
    @apply w-auto flex-nowrap rounded-zf-md p-0.5;
  }

  :deep(.el-segmented__group) {
    @apply w-full min-w-max gap-0;

    @screen sm {
      @apply w-auto;
    }
  }

  :deep(.el-segmented__item) {
    @apply relative flex min-h-9 min-w-0 flex-auto cursor-pointer items-center justify-center rounded-zf-md px-3 py-0 text-sm font-medium text-regular transition-colors;

    @screen sm {
      @apply min-h-0 flex-none rounded-zf-sm px-3 py-1.5 text-xs;
    }

    &:hover:not(.is-selected):not(.is-disabled) {
      @apply bg-zf-hover text-primary;
    }

    &.is-disabled {
      @apply cursor-not-allowed opacity-60;
    }

    &.is-selected {
      @apply text-primary;
    }
  }

  :deep(.el-segmented__item-label) {
    @apply whitespace-nowrap;
  }

  :deep(.el-segmented__item-selected) {
    @apply rounded-zf-md;
    background-color: var(--zf-segment-thumb-bg);
    box-shadow: var(--zf-segment-thumb-shadow);

    @screen sm {
      @apply rounded-zf-sm;
    }
  }

  :deep(.el-segmented__item-selected.is-focus-visible)::before {
    @apply outline-zp;
  }

  .zf-filter-segment__item {
    @apply flex items-center justify-center gap-1.5 py-1 text-center leading-5 sm:whitespace-nowrap sm:py-0;
  }

  .zf-filter-segment__item--with-icon {
    @apply flex-col gap-1 py-1 sm:flex-row sm:gap-1.5 sm:py-0;
  }

  .zf-filter-segment__badge {
    @apply inline-flex items-center rounded-zf-sm bg-zp/10 px-1.5 py-0.5 text-3xs font-semibold tabular-nums text-zp;
  }

  .status-dot-sm {
    @apply h-1.5 w-1.5 rounded-full;
  }

  &.zf-filter-segment--success {
    :deep(.el-segmented__item-selected) {
      @apply bg-success shadow-sm dark:bg-success/25 dark:shadow-none;
    }

    :deep(.el-segmented__item.is-selected) {
      @apply text-white dark:text-success;
    }
  }

  &.zf-filter-segment--warning {
    :deep(.el-segmented__item-selected) {
      @apply bg-warning shadow-sm dark:bg-warning/25 dark:shadow-none;
    }

    :deep(.el-segmented__item.is-selected) {
      @apply text-white dark:text-warning;
    }
  }

  &.zf-filter-segment--danger {
    :deep(.el-segmented__item-selected) {
      @apply bg-danger shadow-sm dark:bg-danger/25 dark:shadow-none;
    }

    :deep(.el-segmented__item.is-selected) {
      @apply text-white dark:text-danger;
    }
  }

  &.zf-filter-segment--primary {
    :deep(.el-segmented__item-selected) {
      @apply bg-zp shadow-sm dark:bg-zp/25 dark:shadow-none;
    }

    :deep(.el-segmented__item.is-selected) {
      @apply text-on-zp dark:text-zp;
    }
  }

  &.zf-filter-segment--soft.zf-filter-segment--success {
    :deep(.el-segmented__item-selected) {
      @apply bg-success-soft shadow-none dark:bg-success/20;
      box-shadow: inset 0 0 0 1px var(--el-color-success-light-7);
    }

    :deep(.el-segmented__item.is-selected) {
      @apply text-success;
    }
  }

  &.zf-filter-segment--soft.zf-filter-segment--warning {
    :deep(.el-segmented__item-selected) {
      @apply bg-warning-soft shadow-none dark:bg-warning/20;
      box-shadow: inset 0 0 0 1px var(--el-color-warning-light-7);
    }

    :deep(.el-segmented__item.is-selected) {
      @apply text-warning;
    }
  }

  &.zf-filter-segment--soft.zf-filter-segment--danger {
    :deep(.el-segmented__item-selected) {
      @apply bg-danger-soft shadow-none dark:bg-danger/20;
      box-shadow: inset 0 0 0 1px var(--el-color-danger-light-7);
    }

    :deep(.el-segmented__item.is-selected) {
      @apply text-danger;
    }
  }

  &.zf-filter-segment--soft.zf-filter-segment--primary {
    :deep(.el-segmented__item-selected) {
      @apply bg-zp/10 shadow-none dark:bg-zp/20;
      box-shadow: inset 0 0 0 1px var(--el-color-primary-light-7);
    }

    :deep(.el-segmented__item.is-selected) {
      @apply text-zp;
    }
  }

  &.zf-filter-segment--static {
    @apply w-auto flex-nowrap rounded-zf-md;

    :deep(.el-segmented__group) {
      @apply w-auto;
    }

    :deep(.el-segmented__item) {
      @apply min-h-0 flex-none rounded-zf-sm px-3 py-1.5 text-xs;
    }

    :deep(.el-segmented__item-selected) {
      @apply rounded-zf-sm;
    }

    :deep(.el-segmented__item-label) {
      @apply whitespace-nowrap;
    }

    .zf-filter-segment__item {
      @apply whitespace-nowrap py-0;
    }

    .zf-filter-segment__item--with-icon {
      @apply flex-row gap-1.5 py-0;
    }
  }

  &.zf-filter-segment--block {
    @apply w-full;

    :deep(.el-segmented__group) {
      @apply w-full;
    }

    :deep(.el-segmented__item) {
      @apply flex-1;
      min-width: max-content;
    }
  }
}
</style>
