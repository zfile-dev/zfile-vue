<template>
  <MdPreview
    v-if="extensions"
    ref="previewRef"
    :key="renderKey"
    :model-value="props.text"
    :theme="isDark ? 'dark' : 'light'"
    :sanitize="sanitizeHtml"
    :no-highlight="!extensions.highlight"
    :no-katex="!extensions.katex"
    :no-mermaid="!extensions.mermaid"
    no-echarts
    class="zf-md-preview"
    @on-html-changed="emit('rendered')"
  />
</template>

<script setup lang="ts">
import type { MarkdownResourceContext } from '~/types/markdown'
import { createMarkdownResourceRenderer } from './markdown-resources'
import DOMPurify from 'dompurify'
import { MdPreview, type ExposePreviewParam } from 'md-editor-v3'
import 'md-editor-v3/lib/preview.css'
import useDarks from '~/composables/useDarks'
import {
  applyMermaidTheme,
  coversMarkdownExtensions,
  detectMarkdownExtensions,
  loadMarkdownExtensions,
  mergeMarkdownExtensions,
  type MarkdownExtensionNeeds,
} from './md-editor-extensions'

const emit = defineEmits<{ rendered: [] }>()
const previewRef = ref<ExposePreviewParam>()
const toast = useToast()
let resourceError = false
let resourceRenderer: ReturnType<typeof createMarkdownResourceRenderer> | undefined
const sanitizeHtml = (html: string) =>
  resourceRenderer
    ? resourceRenderer.sanitize(html)
    : DOMPurify.sanitize(html, { ADD_ATTR: ['target'] })

const { isDark } = useDarks()

const props = defineProps({
  resourceContext: { type: Object as PropType<MarkdownResourceContext>, default: undefined },
  text: {
    type: String,
    required: true,
  },
})

watch(
  () => props.resourceContext,
  (context) => {
    resourceRenderer?.dispose()
    resourceError = false
    resourceRenderer = context
      ? createMarkdownResourceRenderer(
          context,
          () => previewRef.value?.rerender(),
          (path, error) => {
            if (!resourceError)
              toast.warning('部分资源加载失败，请确认资源存在且具有访问权限。', { grouping: true })
            resourceError = true
            console.error('[markdown] 资源加载失败', { path, error })
          }
        )
      : undefined
    nextTick(() => previewRef.value?.rerender())
  },
  { immediate: true, flush: 'sync' }
)
onBeforeUnmount(() => resourceRenderer?.dispose())

const extensions = shallowRef<MarkdownExtensionNeeds>()
const renderKey = ref(0)
let loadToken = 0

watch(
  () => props.text,
  async (text) => {
    const detected = detectMarkdownExtensions(text)
    const current = extensions.value
    if (current && coversMarkdownExtensions(current, detected)) return
    let next = current ? mergeMarkdownExtensions(current, detected) : detected
    const token = ++loadToken
    await loadMarkdownExtensions(next).catch((error: unknown) => {
      console.error('[markdown] 扩展加载失败', error)
      next = { highlight: false, katex: false, mermaid: false }
    })
    if (token !== loadToken) return
    if (next.mermaid) applyMermaidTheme(isDark.value)
    if (current) renderKey.value++
    extensions.value = next
  },
  { immediate: true }
)
</script>

<style scoped>
.zf-md-preview {
  isolation: isolate;
  width: 100%;
  border: 0;
  color: var(--el-text-color-primary);
  background-color: transparent;
  --md-bk-color: transparent;
  --md-theme-bg-color: transparent;
  --md-theme-bg-color-inset: rgb(var(--zf-page-rgb) / 0.72);
  --md-theme-border-color: rgb(var(--zf-border-rgb) / 0.75);
}

html.dark .zf-md-preview {
  --md-bk-color-outstand: rgba(255, 255, 255, 0.08);
  --md-theme-bg-color-inset: rgb(var(--zf-page-rgb) / 0.55);
}

.zf-md-preview :deep(.md-editor-content),
.zf-md-preview :deep(.md-editor-preview-wrapper),
.zf-md-preview :deep(.md-editor-preview) {
  background-color: transparent;
}

.zf-md-preview :deep(.md-editor-preview) {
  color: inherit;
}
</style>
