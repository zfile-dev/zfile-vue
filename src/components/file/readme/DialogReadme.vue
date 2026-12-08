<template>
  <div v-if="dialogEnabled" class="file-readme-dialog-wrapper">
    <button
      type="button"
      class="zf-icon-btn zf-icon-btn--md"
      title="查看目录文档"
      aria-label="查看目录文档"
      aria-haspopup="dialog"
      @click="openReadme"
    >
      <i-heroicons-document-text class="size-4" aria-hidden="true" />
    </button>
    <ZDialog
      v-model="visible"
      show-full-btn
      close-on-click-modal
      append-to-body
      align-center
      style="margin-block: auto"
      size="xl"
      dialog-class="zf-dialog-max-h-90"
      layout="flush"
      title="目录文档"
      @close="saveReminder"
    >
      <template #header>
        <div class="flex min-w-0 flex-1 items-center justify-between gap-3">
          <span class="flex items-center gap-2 font-semibold">
            <i-heroicons-document-text class="size-5 text-secondary" aria-hidden="true" />
            目录文档
          </span>
          <ReadmeEditButton />
        </div>
      </template>
      <MarkdownContentPreview class="zf-readme-dialog__markdown" :text="readmeText" />
      <template #footer="{ close }">
        <div class="flex items-center justify-between gap-3">
          <el-checkbox v-model="remindOnChange">内容更新后再提醒</el-checkbox>
          <el-button type="primary" @click="close">关闭</el-button>
        </div>
      </template>
    </ZDialog>
  </div>
</template>

<script setup lang="ts">
import md5 from 'md5'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import ReadmeEditButton from './ReadmeEditButton.vue'
import useStorageConfigStore from '~/stores/storage-config'

const MarkdownContentPreview = defineAsyncComponent(
  () => import('~/components/md-preview/MarkdownContentPreview.vue')
)
const storageConfigStore = useStorageConfigStore()
const { storageKey, currentPath } = useRouterData()
const readmeDialogCache = useStorage<Record<string, string>>('zfile-readme-dialog-cache', {})
const visible = ref(false)
const remindOnChange = ref(false)

const readmeText = computed(() => storageConfigStore.folderConfig.readmeText || '')
const dialogEnabled = computed(
  () =>
    !!storageKey.value &&
    !!readmeText.value &&
    storageConfigStore.folderConfig.readmeDisplayMode === 'dialog'
)
const cacheKey = computed(() =>
  dialogEnabled.value ? `${storageKey.value}_${currentPath.value || ''}` : ''
)
const contentHash = computed(() => (dialogEnabled.value ? md5(readmeText.value) : ''))
const remembered = computed(
  () => !!cacheKey.value && readmeDialogCache.value[cacheKey.value] === contentHash.value
)

const openReadme = () => {
  remindOnChange.value = remembered.value
  visible.value = true
}

const saveReminder = () => {
  if (!cacheKey.value) return
  if (remindOnChange.value) {
    readmeDialogCache.value[cacheKey.value] = contentHash.value
  } else {
    delete readmeDialogCache.value[cacheKey.value]
  }
}

watch(
  [cacheKey, contentHash],
  () => {
    if (dialogEnabled.value && !remembered.value) openReadme()
    else visible.value = false
  },
  { immediate: true }
)

watch(remembered, (value) => {
  if (value) visible.value = false
})
</script>

<style scoped>
.zf-readme-dialog__markdown {
  padding: 1rem var(--zf-dialog-padding-x);
}

.zf-readme-dialog__markdown :deep(.md-editor-preview > :first-child) {
  @apply mt-0;
}

.zf-readme-dialog__markdown :deep(.md-editor-preview > :last-child) {
  @apply mb-0;
}
</style>
