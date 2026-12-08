<template>
  <ZDialog
    v-model="isShow"
    show-full-btn
    :form-data="readmeText"
    append-to-body
    destroy-on-close
    :title="props.title"
    top="5vh"
    width="80%"
    dialog-class="zf-readme-editor-dialog zf-dialog-content-flex-col"
  >
    <MdEditor
      v-model="readmeText"
      class="zf-readme-editor-dialog__editor"
      :theme="isDark ? 'dark' : 'light'"
      :toolbars-exclude="['fullscreen', 'pageFullscreen']"
      no-upload-img
      no-echarts
    />
    <template #footer="{ close }">
      <span class="dialog-footer">
        <el-button @click="close">取消</el-button>
        <el-button type="primary" @click="saveDialog">保存</el-button>
      </span>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { MdEditor as MdEditorComponent } from 'md-editor-v3'
import 'md-editor-v3/lib/style.css'
import {
  ALL_MARKDOWN_EXTENSIONS,
  applyMermaidTheme,
  loadMarkdownExtensions,
} from '~/components/md-preview/md-editor-extensions'
import useDarks from '~/composables/useDarks'

const { isDark } = useDarks()

const MdEditor = defineAsyncComponent(() =>
  loadMarkdownExtensions(ALL_MARKDOWN_EXTENSIONS).then(() => {
    applyMermaidTheme(isDark.value)
    return MdEditorComponent
  })
)

const readmeText = ref('')
const isShow = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val),
})

const props = defineProps({
  visible: {
    type: Boolean,
    required: true,
  },
  title: {
    type: String,
    default: '',
  },
  modelValue: {
    type: String,
    default: '',
  },
})

const emit = defineEmits(['update:modelValue', 'update:visible'])

onMounted(() => {
  readmeText.value = props.modelValue
})

const saveDialog = () => {
  emit('update:modelValue', readmeText.value)
  emit('update:visible', false)
}
</script>

<style scoped>
.zf-readme-editor-dialog__editor {
  height: 70vh;
}

:global(.zf-readme-editor-dialog.zf-dialog--fullscreen .zf-readme-editor-dialog__editor) {
  @apply min-h-0 flex-1;
  height: auto;
}
</style>
