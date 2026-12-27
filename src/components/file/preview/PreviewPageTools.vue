<template>
  <div class="flex h-full min-h-0 flex-col">
    <div
      class="zf-scrollbar flex shrink-0 items-center overflow-x-auto border-b border-border-light px-2 py-1 md:px-4"
    >
      <slot name="header" />
    </div>
    <slot />
  </div>
</template>

<script setup lang="ts">
defineOptions({ inheritAttrs: false })
</script>
