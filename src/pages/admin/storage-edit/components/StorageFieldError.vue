<template>
  <div class="mt-1 flex w-full items-start gap-1 text-xs leading-5 text-danger" role="alert">
    <ExclamationCircleIcon class="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
    <span class="min-w-0 break-words">{{ message }}</span>
  </div>
</template>

<script setup lang="ts">
import ExclamationCircleIcon from '~icons/heroicons/exclamation-circle'

defineProps<{ message: string }>()
</script>
