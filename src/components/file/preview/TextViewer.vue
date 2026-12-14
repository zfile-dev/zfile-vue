<template>
  <div class="h-full">
    <PreviewErrorState v-if="loadError" title="文本读取失败" :description="loadError">
      <template #actions>
        <el-button v-if="fileUrl" @click="reloadCount++">
          <i-heroicons-arrow-path class="h-4 w-4" aria-hidden="true" />
          <span>重新加载</span>
        </el-button>
      </template>
    </PreviewErrorState>
    <div v-else-if="!fileContent" class="space-y-4 py-4" role="status">
      <span class="text-sm text-secondary">正在读取文本…</span>
      <el-skeleton :rows="4" aria-hidden="true" />
    </div>
    <FileCodeEditor
      v-else
      ref="vceRef"
      :file-name="fileName"
      :model-value="fileContent"
      :language="fileSuffix"
      :readonly="!!storageConfigStore.textEditUnavailableReason"
      :hide-save="storageConfigStore.isSharePreview"
      :readonly-reason="storageConfigStore.textEditUnavailableReason"
    />
  </div>
</template>

<script setup lang="ts">
import { previewHttpError } from '~/utils/preview-error'
import { isAxiosError } from 'axios'
import { getFileTextReq } from '~/api/home/common'
import PreviewErrorState from '~/components/file/preview/PreviewErrorState.vue'
import FileCodeEditor from '~/components/vue-codemirror/FileCodeEditor.vue'
import useStorageConfigStore from '~/stores/storage-config'
import { getFileSuffix } from '~/utils'

const storageConfigStore = useStorageConfigStore()

const props = defineProps({
  fileUrl: {
    type: String,
    default: '',
  },
  fileName: {
    type: String,
    default: '',
  },
})

const fileSuffix = computed(() => getFileSuffix(props.fileName))

const fileContent = shallowRef<Blob | null>(null)
const loadError = ref('')
const reloadCount = ref(0)
const vceRef = ref<InstanceType<typeof FileCodeEditor>>()

watch(
  [() => props.fileUrl, () => props.fileName, reloadCount],
  async ([url], _, onCleanup) => {
    fileContent.value = null
    loadError.value = ''
    if (!url) {
      loadError.value = '缺少文件地址，请重新打开文件。'
      return
    }

    const controller = new AbortController()
    onCleanup(() => controller.abort())
    try {
      const response = await getFileTextReq(url, 'blob', controller.signal)
      if (!controller.signal.aborted) fileContent.value = response.data
    } catch (error) {
      if (controller.signal.aborted) return
      const status = isAxiosError(error) ? error.response?.status : undefined
      loadError.value = status ? previewHttpError(status) : '请检查网络连接和存储源的跨域访问设置。'
    }
  },
  { immediate: true }
)

defineExpose({ codeEditor: vceRef })
</script>
