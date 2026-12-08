<template>
  <section
    v-if="visible"
    class="zf-readme"
    :class="`zf-readme--${displayMode}`"
    :style="{ '--zf-readme-fold-height': `${foldHeight}px` }"
    aria-label="目录文档"
  >
    <div class="zf-readme__head">
      <span class="zf-readme__title">
        <i-heroicons-document-text class="size-4 text-secondary" aria-hidden="true" />
        目录文档
      </span>
      <ReadmeEditButton class="ml-auto" />
    </div>
    <div :id="bodyId" class="zf-readme__body" :class="{ 'is-folded': folded }">
      <div ref="contentRef">
        <MarkdownContentPreview :text="readmeText" :resource-context="resourceContext" />
      </div>
    </div>
    <button
      v-if="foldable"
      type="button"
      class="zf-readme__toggle"
      :aria-expanded="!folded"
      :aria-controls="bodyId"
      @click="expanded = !expanded"
    >
      {{ folded ? '展开全文' : '收起' }}
      <i-heroicons-chevron-down
        class="size-3.5 transition-transform"
        :class="{ 'rotate-180': !folded }"
        aria-hidden="true"
      />
    </button>
  </section>
</template>

<script setup lang="ts">
import useMarkdownResourceContext from '~/composables/file/useMarkdownResourceContext'
import { useElementSize } from '@vueuse/core'
import { isMobile } from '~/utils'
import ReadmeEditButton from './ReadmeEditButton.vue'
const MarkdownContentPreview = defineAsyncComponent(
  () => import('~/components/md-preview/MarkdownContentPreview.vue')
)
import useStorageConfigStore from '~/stores/storage-config'
const storageConfigStore = useStorageConfigStore()

let { storageKey } = useRouterData()

const props = defineProps<{
  displayMode: 'top' | 'bottom'
}>()

const FOLD_SLACK_PX = 48

const bodyId = useId()
const contentRef = ref<HTMLElement>()
const { height: contentHeight } = useElementSize(contentRef)
const expanded = ref(false)

const createMarkdownContext = useMarkdownResourceContext()
const resourceContext = computed(() => {
  const path = storageConfigStore.folderConfig.readmeFilePath
  return path ? createMarkdownContext(path) : undefined
})

const readmeText = computed(() => storageConfigStore.folderConfig.readmeText || '')
const visible = computed(() => {
  return (
    Boolean(storageKey.value) &&
    storageConfigStore.folderConfig.readmeDisplayMode === props.displayMode &&
    Boolean(readmeText.value)
  )
})
const foldHeight = computed(() => (isMobile.value ? 128 : 168))
const foldable = computed(
  () => props.displayMode === 'top' && contentHeight.value > foldHeight.value + FOLD_SLACK_PX
)
const folded = computed(() => foldable.value && !expanded.value)

watch(readmeText, () => {
  expanded.value = false
})
</script>

<style scoped>
.zf-readme {
  padding-inline: var(--zf-file-gutter, 1rem);
}

.zf-readme--top {
  @apply border-b border-border-light pb-4 pt-3;
}

.zf-readme--bottom {
  @apply mt-7 border-t border-border-light pb-7 pt-4;
}

.zf-readme :deep(.md-editor-preview > :first-child) {
  @apply mt-0;
}

.zf-readme__head {
  @apply mb-2 flex h-8 items-center gap-2;
}

.zf-readme__title {
  @apply flex items-center gap-1.5 text-sm font-semibold text-regular;
}

.zf-readme__body.is-folded {
  @apply relative overflow-hidden;
  max-height: var(--zf-readme-fold-height);
}

.zf-readme__body.is-folded::after {
  @apply pointer-events-none absolute inset-x-0 bottom-0 h-16;
  content: '';
  background: linear-gradient(rgb(var(--zf-surface-rgb) / 0), rgb(var(--zf-surface-rgb)));
}

.zf-readme__toggle {
  @apply -ml-1.5 mt-1 inline-flex cursor-pointer items-center gap-1 rounded-zf-md border-0 bg-transparent px-1.5 py-1 text-sm text-zp transition-colors hover:bg-zp/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp;
}
</style>
