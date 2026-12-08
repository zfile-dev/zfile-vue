<template>
  <span class="inline-flex min-w-0 max-w-full items-center gap-1.5 align-middle">
    <span class="truncate" :title="name">{{ name }}</span>
    <ZStatusBadge v-if="inactive" type="neutral" size="sm" class="shrink-0">已停用</ZStatusBadge>
  </span>
</template>

<script setup lang="ts">
defineProps<{ name?: string; inactive: boolean }>()
</script>
