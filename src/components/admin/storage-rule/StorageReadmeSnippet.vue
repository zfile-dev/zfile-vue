<template>
  <div
    class="rounded-zf-md border bg-surface px-3 py-2.5"
    :class="dialog ? 'border-border shadow-lg' : 'border-border-light'"
    data-testid="storage-readme-snippet"
  >
    <div class="mb-1.5 flex items-center justify-between gap-2">
      <span class="min-w-0 truncate text-xs font-medium text-secondary" :title="title">
        {{ title }}
      </span>
      <span class="flex shrink-0 items-center gap-1">
        <slot name="actions"></slot>
        <ElTag size="small" effect="plain" type="primary">{{ positionLabel }}</ElTag>
      </span>
    </div>
    <p
      v-if="excerpt"
      class="line-clamp-4 whitespace-pre-line break-words text-xs leading-5 text-regular"
    >
      {{ excerpt }}
    </p>
    <p v-else class="text-xs italic text-placeholder">文档内容为空</p>
  </div>
</template>

<script setup lang="ts">
const props = defineProps<{
  text?: string
  displayMode?: string
  ruleName?: string
}>()

const EXCERPT_LENGTH = 160

const dialog = computed(() => props.displayMode === 'dialog')

const title = computed(() => {
  const prefix = dialog.value ? '进入目录时弹出' : '目录文档'
  return props.ruleName ? `${prefix} · ${props.ruleName}` : prefix
})

const positionLabel = computed(
  () => ({ top: '顶部显示', bottom: '底部显示', dialog: '弹窗显示' })[props.displayMode ?? ''] ?? ''
)

const excerpt = computed(() => {
  const plain = (props.text ?? '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+])\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\n{2,}/g, '\n')
    .trim()
  return plain.length > EXCERPT_LENGTH ? `${plain.slice(0, EXCERPT_LENGTH)}…` : plain
})
</script>
