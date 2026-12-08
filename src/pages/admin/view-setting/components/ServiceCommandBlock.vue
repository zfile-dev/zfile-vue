<template>
  <div
    class="flex items-start gap-2 rounded-zf-md border border-border-light bg-surface py-2 pl-3 pr-2"
  >
    <pre
      class="min-w-0 flex-1 whitespace-pre-wrap break-all font-mono text-xs leading-5 text-regular"
      >{{ command }}</pre
    >
    <ZCopyButton :text="command" label="命令" />
  </div>
</template>

<script setup lang="ts">
import ZCopyButton from '~/components/ZCopyButton.vue'

defineProps<{ command: string }>()
</script>
