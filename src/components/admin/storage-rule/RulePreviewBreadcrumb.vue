<template>
  <nav
    class="flex shrink-0 flex-wrap items-center gap-1 border-b border-border px-4 py-2 text-sm"
    aria-label="预览目录"
  >
    <template v-for="(item, index) in items" :key="item.path">
      <span v-if="index" class="text-placeholder">/</span>
      <button
        type="button"
        class="min-w-0 break-all rounded-zf-sm px-1.5 py-1 text-secondary transition-colors hover:bg-zf-hover hover:text-primary disabled:text-regular"
        :disabled="item.path === currentPath"
        @click="emit('navigate', item.path)"
      >
        {{ item.label }}
      </button>
    </template>
    <ElTooltip
      v-if="rootPath && rootPath !== '/'"
      :content="rootPathTooltip || `当前身份的根路径为 ${rootPath}`"
      placement="top"
    >
      <span class="ml-auto max-w-full truncate text-xs text-placeholder" :title="rootPath"
        >根路径：{{ rootPath }}</span
      >
    </ElTooltip>
  </nav>
</template>

<script setup lang="ts">
const props = defineProps<{
  currentPath: string
  rootPath?: string
  rootPathTooltip?: string
}>()

const emit = defineEmits<{
  navigate: [path: string]
}>()

const items = computed(() => {
  const segments = props.currentPath.split('/').filter(Boolean)
  return [
    { label: '根目录', path: '/' },
    ...segments.map((segment, index) => ({
      label: segment,
      path: `/${segments.slice(0, index + 1).join('/')}`,
    })),
  ]
})
</script>
