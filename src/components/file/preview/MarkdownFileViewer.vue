<template>
  <div ref="viewer" class="content relative flex h-full min-h-0 overflow-hidden">
    <button
      v-if="overlayOpen"
      type="button"
      tabindex="-1"
      class="zf-scrim absolute inset-0 z-20"
      aria-label="关闭目录遮罩"
      @click="closeOutline"
    />
    <MarkdownFileOutline
      v-if="outlineOpen && scrollRoot"
      ref="outline"
      :scroll-root="scrollRoot"
      :class="{ 'absolute inset-y-0 left-0 z-30 shadow-lg': overlayOpen }"
      @close="closeOutline"
      @navigate="overlayOpen && closeOutline()"
    />
    <div
      ref="scrollRoot"
      class="dialog-scroll zf-scrollbar min-w-0 flex-1 overflow-y-auto overflow-x-hidden py-2.5"
      :class="{ 'zf-markdown-preview__code-wrap': codeWrap, 'pl-5': outlineOpen && !overlayOpen }"
      :inert="overlayOpen"
    >
      <MarkdownContentPreview
        v-if="contentReady"
        :text="fileContent"
        :resource-context="resourceContext"
        @rendered="onRendered"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import type { MarkdownResourceContext } from '~/types/markdown'
import { onMounted, ref, watch } from 'vue'
import MarkdownContentPreview from '~/components/md-preview/MarkdownContentPreview.vue'
import MarkdownFileOutline from './MarkdownFileOutline.vue'
import { useModalLayerRegistration } from '~/composables/useModalLayer'
import { useDialogBackClose } from '~/components/common/dialog/useDialogBackClose'
import { getFileTextReq } from '~/api/home/common'

const toast = useToast()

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
  // 外部传入的文本可能含有尚未保存的编辑。
  textContent: {
    type: String,
    default: undefined,
  },
  codeWrap: {
    type: Boolean,
    default: false,
  },
})

const viewer = ref<HTMLElement>()
const scrollRoot = ref<HTMLElement>()
const outline = ref<InstanceType<typeof MarkdownFileOutline>>()
const outlineOpen = ref(false)
const rendered = ref(false)
const { width } = useElementSize(viewer)
const overlayOpen = computed(() => outlineOpen.value && width.value < 640)
let trigger: HTMLElement | null = null

const closeOutline = () => {
  outlineOpen.value = false
  trigger?.focus()
}
const toggleOutline = (event: MouseEvent) => {
  if (outlineOpen.value) return closeOutline()
  trigger = event.currentTarget as HTMLElement
  outlineOpen.value = true
  nextTick(() => outline.value?.focus())
}
const onRendered = () => {
  rendered.value = true
  nextTick(() => outline.value?.refresh())
}
useModalLayerRegistration(overlayOpen, { source: 'markdown-outline', onEscape: closeOutline })
useDialogBackClose({ visible: () => overlayOpen.value, close: closeOutline })
defineExpose({ outlineOpen, rendered, toggleOutline })

const fileContent = ref('')
const contentReady = ref(false)

onMounted(() => {
  if (props.textContent !== undefined) {
    fileContent.value = props.textContent
    contentReady.value = true
    return
  }
  let fileUrl = props.fileUrl
  getFileTextReq(fileUrl, 'text')
    .then((res) => {
      fileContent.value = res.data
      contentReady.value = true
    })
    .catch(() => {
      toast.error(`文件加载失败，请检查文件地址是否有效，或服务器是否限制了访问。`, {
        duration: 0,
        grouping: true,
      })
    })
})

watch(
  () => props.textContent,
  (newVal) => {
    if (newVal !== undefined) {
      fileContent.value = newVal
      contentReady.value = true
    }
  }
)
</script>

<style scoped>
.content .zf-markdown-preview__code-wrap :deep(pre),
.content .zf-markdown-preview__code-wrap :deep(pre code) {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  word-break: normal;
}
</style>
