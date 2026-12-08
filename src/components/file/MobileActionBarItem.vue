<template>
  <component
    :is="tag"
    class="flex w-full items-center gap-3 rounded-zf-lg border-0 bg-zf-tile px-3 py-2.5 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
    :class="
      action.disabled
        ? 'cursor-not-allowed opacity-40'
        : [
            draggableHandle ? 'cursor-grab' : 'cursor-pointer',
            'hover:bg-zf-hover active:bg-zf-hover',
          ]
    "
    :disabled="tag === 'button' ? action.disabled : undefined"
    @click="$emit('action', action)"
  >
    <div
      class="flex size-9 flex-none items-center justify-center rounded-zf-md bg-surface text-regular shadow-sm"
      :class="{ 'touch-none': draggableHandle }"
      :data-menu-drag-handle="draggableHandle ? '' : undefined"
    >
      <component :is="action.icon" class="size-5" />
    </div>
    <div class="min-w-0 flex-1">
      <div class="text-sm font-semibold leading-snug text-primary">
        {{ action.label }}
      </div>
      <div v-if="action.desc" class="mt-0.5 text-xs text-secondary">
        {{ action.desc }}
      </div>
    </div>
    <slot name="suffix">
      <IconChevronRight v-if="action.subMenu" class="size-4 flex-none text-secondary" />
    </slot>
  </component>
</template>

<script setup lang="ts">
import IconChevronRight from '~icons/mdi/chevron-right'

defineProps({
  action: {
    type: Object,
    required: true,
  },
  tag: {
    type: String,
    default: 'button',
  },
  draggableHandle: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['action'])
</script>
