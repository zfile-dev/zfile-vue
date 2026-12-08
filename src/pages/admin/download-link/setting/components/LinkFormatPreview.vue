<template>
  <p class="min-w-0 break-all font-mono text-xs leading-6 text-secondary sm:text-right">
    {{ base }}<code class="code font-mono">{{ highlight }}</code
    >{{ rest }}
  </p>
</template>

<script setup lang="ts">
defineProps<{
  base: string
  highlight: string
  rest: string
}>()
</script>
