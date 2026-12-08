<template>
  <button
    type="button"
    class="group-header flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3 py-2 text-left text-sm transition-colors hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-zp"
    :aria-expanded="isExpanded"
    @click="$emit('toggle')"
  >
    <ChevronRight20SolidIcon
      class="h-4 w-4 shrink-0 text-placeholder transition-transform duration-200"
      :class="{ 'rotate-90': isExpanded }"
    />
    <span class="font-medium text-regular">{{ title }}</span>
    <span class="rounded-full bg-zf-tile px-1.5 py-0.5 text-xs text-secondary">
      {{ count }}
    </span>
  </button>
</template>

<script setup lang="ts">
import ChevronRight20SolidIcon from '~icons/heroicons/chevron-right-20-solid'

defineProps<{
  title: string
  count: number
  isExpanded: boolean
}>()

defineEmits<{
  toggle: []
}>()
</script>
