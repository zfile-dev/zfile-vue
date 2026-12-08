<template>
  <div
    class="flex flex-col items-center justify-center gap-4 text-sm text-secondary"
    role="status"
    aria-live="polite"
  >
    <span class="zf-spinner h-10 w-10 border-4" aria-hidden="true"></span>
    <span class="font-medium">
      <slot>{{ text }}</slot>
    </span>
  </div>
</template>

<script setup lang="ts">
withDefaults(defineProps<{ text?: string }>(), { text: '正在加载…' })
</script>
