<template>
  <component
    :is="page ? PreviewPageTools : ZDialog"
    v-model="visible"
    show-full-btn
    top="5vh"
    width="90%"
    layout="canvas"
    class="zf-dialog-content-h80"
    :title="name"
    :show-footer="false"
  >
    <template #header>
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <span v-if="!page" class="min-w-0 flex-1 truncate font-semibold">{{ name }}</span>
        <el-button
          link
          :disabled="!finalUrl || !viewerRef"
          class="flex-shrink-0"
          @mousedown.stop
          @click.stop="viewerRef?.refreshPreview()"
        >
          <el-icon class="mr-1"><RefreshIcon /></el-icon>
          刷新缓存
        </el-button>
        <el-button
          v-if="storageConfigStore.globalConfig.kkFileViewShowNewTabButton"
          link
          :disabled="!finalUrl"
          class="flex-shrink-0"
          @mousedown.stop
          @click.stop="openInNewTab"
        >
          <el-icon class="mr-1"><OpenInNewIcon /></el-icon>
          新标签
        </el-button>
      </div>
    </template>
    <KkFileViewer
      v-if="visible"
      ref="viewerRef"
      :url="url"
      :name="name"
      :path="path"
      :time="time"
    />
  </component>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, ref } from 'vue'
import { ElButton, ElIcon } from 'element-plus'
import usePreviewPage from '~/composables/file/usePreviewPage'
import PreviewPageTools from './PreviewPageTools.vue'
const page = usePreviewPage()
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import PreviewDialogSkeleton from '~/components/file/preview/PreviewDialogSkeleton.vue'
import useKkFileViewDialog from '~/composables/file/useKkFileViewDialog'
import useStorageConfigStore from '~/stores/storage-config'
import { buildKkFileViewUrl } from '~/utils/models/path'
import OpenInNewIcon from '~icons/material-symbols/open-in-new'
import RefreshIcon from '~icons/material-symbols/refresh'
import useKkFileViewOptions from '~/composables/file/useKkFileViewOptions'

const viewerRef = ref<{ refreshPreview: () => void } | null>(null)
const { getPreviewOptions } = useKkFileViewOptions()

const KkFileViewer = defineAsyncComponent({
  loader: () => import('~/components/file/preview/KkFileViewer.vue'),
  loadingComponent: PreviewDialogSkeleton,
})

const { visible, name, url, path, time } = page ?? useKkFileViewDialog()
const storageConfigStore = useStorageConfigStore()

// 与 KkFileViewer 内 iframe 用同一构建逻辑，保证新标签 URL 与弹窗预览缓存键一致
const finalUrl = computed(() => {
  const kkFileViewUrl = storageConfigStore.globalConfig.kkFileViewUrl
  if (!kkFileViewUrl || !url.value) return null
  return buildKkFileViewUrl(
    { name: name.value, url: url.value, path: path.value, time: time.value },
    kkFileViewUrl,
    getPreviewOptions()
  )
})

const openInNewTab = () => {
  if (!finalUrl.value) return
  window.open(finalUrl.value, '_blank')
}
</script>
