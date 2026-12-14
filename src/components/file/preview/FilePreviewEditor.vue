<template>
  <div class="md-editable">
    <div
      class="md-editable__body grid overflow-hidden"
      :class="
        mode === 'split'
          ? 'grid-cols-1 grid-rows-2 md:grid-cols-2 md:grid-rows-1'
          : 'grid-cols-1 grid-rows-1'
      "
    >
      <FileCodeEditor
        v-if="canEdit && blob"
        v-show="mode !== 'preview'"
        ref="vceRef"
        class="min-h-0 min-w-0"
        :file-name="fileName"
        :model-value="blob"
        :language="format"
        :readonly="!!storageConfigStore.textEditUnavailableReason"
        :readonly-reason="storageConfigStore.textEditUnavailableReason"
        @load-text="onLoadText"
        @change="text = $event"
      />

      <div
        v-show="mode !== 'edit'"
        class="min-h-0 min-w-0 overflow-hidden"
        :class="{
          'border-t border-border-light md:border-l md:border-t-0 md:pl-3': mode === 'split',
        }"
      >
        <HtmlFileViewer
          v-if="format === 'html'"
          :file-name="fileName"
          :file-url="fileUrl"
          :text-content="canEdit ? previewText : undefined"
        />
        <MarkdownFileViewer
          v-else-if="format === 'markdown' && mode !== 'edit'"
          ref="markdownViewer"
          :file-name="fileName"
          :file-url="fileUrl"
          :text-content="canEdit ? previewText : undefined"
          :code-wrap="codeWrap"
          :resource-context="resourceContext"
        />
      </div>

      <div v-if="canEdit && !loaded" class="md-editable__loading">加载中…</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { MarkdownResourceContext } from '~/types/markdown'
import { computed, onMounted, ref } from 'vue'
import { refDebounced } from '@vueuse/core'
import EyeOutlineIcon from '~icons/mdi/eye-outline'
import PencilOutlineIcon from '~icons/mdi/pencil-outline'
import ViewSplitVerticalIcon from '~icons/mdi/view-split-vertical'
import MarkdownFileViewer from '~/components/file/preview/MarkdownFileViewer.vue'
import HtmlFileViewer from '~/components/file/preview/HtmlFileViewer.vue'
import FileCodeEditor from '~/components/vue-codemirror/FileCodeEditor.vue'
import useStorageConfigStore from '~/stores/storage-config'
import useSetting from '~/composables/header/useSetting'
import type { FilePreviewMode } from '~/types/file-preview'
import { getFileTextReq } from '~/api/home/common'

const toast = useToast()
const storageConfigStore = useStorageConfigStore()
const { zfileSettingCache } = useSetting()

const props = defineProps({
  resourceContext: { type: Object as PropType<MarkdownResourceContext>, default: undefined },
  fileUrl: {
    type: String,
    default: '',
  },
  fileName: {
    type: String,
    default: '',
  },
  format: {
    type: String as PropType<'html' | 'markdown'>,
    required: true,
  },
})

// 分享或搜索上下文可能尚未提供权限对象；可选链避免预览与关闭判定抛错。
const canEdit = computed(
  () => !storageConfigStore.isSharePreview && !!storageConfigStore?.permission?.textEdit
)

const autoEditEmptyFile = ref(false)
const mode = computed<FilePreviewMode>(() => {
  if (!canEdit.value || storageConfigStore.textEditUnavailableReason) {
    return 'preview'
  }
  if (autoEditEmptyFile.value) {
    return 'edit'
  }
  const { htmlPreviewMode = 'preview', markdownPreviewMode = 'preview' } = zfileSettingCache.value
  return props.format === 'html' ? htmlPreviewMode : markdownPreviewMode
})
const codeWrap = computed({
  get: () => {
    const { markdownPreviewCodeWrap = false } = zfileSettingCache.value
    return markdownPreviewCodeWrap
  },
  set: (value: boolean) => {
    zfileSettingCache.value.markdownPreviewCodeWrap = value
  },
})
const text = ref('')
const debouncedText = refDebounced(text, 250)
const previewText = computed(() => (mode.value === 'split' ? debouncedText.value : text.value))
const loaded = ref(false)
const blob = shallowRef<Blob | null>(null)

const markdownViewer = ref<InstanceType<typeof MarkdownFileViewer>>()
const vceRef = ref<InstanceType<typeof FileCodeEditor>>()

const modeItems = computed(() => [
  { value: 'preview' as const, label: '预览', icon: EyeOutlineIcon, disabled: false },
  {
    value: 'edit' as const,
    label: '编辑',
    icon: PencilOutlineIcon,
    disabled: !canEdit.value || !!storageConfigStore.textEditUnavailableReason,
  },
  {
    value: 'split' as const,
    label: '分栏',
    icon: ViewSplitVerticalIcon,
    disabled: !canEdit.value || !!storageConfigStore.textEditUnavailableReason,
  },
])

onMounted(() => {
  if (!canEdit.value) {
    return
  }
  getFileTextReq(props.fileUrl)
    .then((res) => {
      blob.value = res.data
    })
    .catch(() => {
      toast.error(`文件加载失败，请检查文件地址是否有效，或服务器是否限制了访问。`, {
        duration: 0,
        grouping: true,
      })
    })
})

const onLoadText = (value: string) => {
  text.value = value
  if (!loaded.value && value === '' && !storageConfigStore.textEditUnavailableReason) {
    autoEditEmptyFile.value = true
  }
  loaded.value = true
}

const setMode = (value: FilePreviewMode) => {
  autoEditEmptyFile.value = false
  if (props.format === 'html') {
    zfileSettingCache.value.htmlPreviewMode = value
  } else {
    zfileSettingCache.value.markdownPreviewMode = value
  }
}

defineExpose({
  codeEditor: vceRef,
  markdownViewer,
  mode,
  codeWrap,
  setCodeWrap: (value: boolean) => {
    codeWrap.value = value
  },
  modeItems,
  setMode,
})
</script>

<style scoped>
.md-editable {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.md-editable__body {
  position: relative;
  flex: 1;
  min-height: 0;
}

.md-editable__loading {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  color: var(--el-text-color-secondary);
}
</style>
