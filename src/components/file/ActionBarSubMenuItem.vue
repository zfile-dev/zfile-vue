<template>
  <button
    type="button"
    :class="[
      mobile
        ? 'flex w-full items-center gap-3 rounded-zf-lg border-0 bg-zf-tile px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp active:bg-zf-hover'
        : 'zf-menu-option',
      draggableHandle ? 'cursor-grab' : 'cursor-pointer',
    ]"
    :aria-label="action.label"
  >
    <div
      class="flex flex-none items-center justify-center rounded-zf-md"
      :class="[
        mobile ? 'size-9 bg-surface shadow-sm' : 'size-8 bg-zf-tile',
        action.isActive ? 'text-zp' : 'text-regular',
        { 'touch-none': draggableHandle },
      ]"
      :data-menu-drag-handle="draggableHandle ? '' : undefined"
    >
      <component
        :is="action.icon"
        v-if="action.icon"
        :class="mobile ? 'size-5' : 'size-4'"
        aria-hidden="true"
      />
    </div>
    <span
      class="min-w-0 flex-1 text-sm text-primary"
      :class="mobile ? 'font-semibold leading-snug' : 'truncate font-medium'"
    >
      {{ action.label }}
    </span>
    <slot name="suffix">
      <IconCheck
        v-if="action.isActive"
        class="flex-none text-zp"
        :class="mobile ? 'size-5' : 'size-4'"
        aria-hidden="true"
      />
    </slot>
  </button>
</template>

<script setup lang="ts">
import IconCheck from '~icons/mdi/check'
import type { ActionSubItem } from '~/composables/file/useFileActions.types'

defineProps<{
  action: Pick<ActionSubItem, 'label' | 'icon' | 'isActive'>
  mobile?: boolean
  draggableHandle?: boolean
}>()
</script>
