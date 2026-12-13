<template>
  <button
    ref="button"
    type="button"
    class="zf-file-tree__trigger relative inline-flex h-[34px] shrink-0 items-center gap-1.5 rounded-zf-md border-0 bg-transparent pl-0.5 pr-2.5 text-sm leading-5 text-regular hover:bg-zf-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
    aria-label="展开目录树"
  >
    <i-lucide-panel-left-open
      class="size-4 shrink-0 -translate-y-px"
      :data-preview-anchor="iconAnchor"
      aria-hidden="true"
    />
    <span>目录</span>
  </button>
</template>

<script setup lang="ts">
defineProps<{ iconAnchor?: string }>()
const button = useTemplateRef('button')
defineExpose({ focus: () => button.value?.focus({ preventScroll: true }) })
</script>

<style scoped>
.zf-file-tree__trigger::after {
  content: '';
  @apply absolute inset-y-2.5 right-0 w-px bg-border;
}
</style>
