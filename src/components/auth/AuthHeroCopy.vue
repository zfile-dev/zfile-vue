<template>
  <h1
    class="whitespace-pre-line font-bold leading-tight text-zfile-sidebar-primary"
    :class="compact ? 'mb-2 text-2xl md:text-3xl' : 'mb-4 text-3xl xl:text-4xl'"
  >
    {{ title }}
  </h1>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    compact?: boolean
  }>(),
  {
    compact: false,
  }
)
</script>
