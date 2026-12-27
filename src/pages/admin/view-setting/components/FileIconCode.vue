<template>
  <div
    class="zf-icon-source min-h-0 min-w-0 overflow-hidden rounded-zf-md border border-border bg-page focus-within:border-zp"
  >
    <Codemirror
      v-model="code"
      :disabled="disabled"
      :extensions="extensions"
      :tab-size="2"
      :indent-with-tab="false"
      :style="{ height: '100%' }"
      placeholder="在此输入或粘贴带 viewBox 的静态 SVG"
    />
  </div>
</template>
<script setup lang="ts">
import { Codemirror } from 'vue-codemirror'
import { xml } from '@codemirror/lang-xml'
import { EditorView } from '@codemirror/view'
import { syntaxHighlighting } from '@codemirror/language'
import { oneDarkHighlightStyle } from '@codemirror/theme-one-dark'
import useDarks from '~/composables/useDarks'

const props = defineProps<{ label: string; disabled: boolean }>()
const code = defineModel<string>({ required: true })
const { isDark } = useDarks()
const extensions = computed(() => [
  xml(),
  EditorView.lineWrapping,
  EditorView.contentAttributes.of({ 'aria-label': props.label }),
  ...(isDark.value ? [syntaxHighlighting(oneDarkHighlightStyle)] : []),
])
</script>
<style scoped>
.zf-icon-source :deep(.cm-editor) {
  @apply h-full bg-transparent text-sm text-primary outline-none;
}
.zf-icon-source :deep(.cm-scroller) {
  @apply overscroll-contain font-mono leading-6;
}
.zf-icon-source :deep(.cm-gutters .cm-foldGutter) {
  display: none;
}
.zf-icon-source :deep(.cm-gutters) {
  @apply border-border-light bg-page text-secondary;
}
.zf-icon-source :deep(.cm-line) {
  @apply px-3;
}
.zf-icon-source :deep(.cm-content) {
  @apply py-2;
}
.zf-icon-source :deep(.cm-activeLine),
.zf-icon-source :deep(.cm-activeLineGutter) {
  @apply bg-zp/5;
}
.zf-icon-source :deep(.cm-cursor) {
  border-color: var(--el-text-color-primary);
}
.zf-icon-source :deep(.cm-placeholder) {
  @apply text-secondary;
}
</style>
