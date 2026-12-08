<template>
  <ZDialog
    v-model="visible"
    :auto-full-screen="false"
    :form-data="{ name, templateType }"
    class="zf-dialog-max-w-95"
    dialog-class="zf-new-file-dialog"
    size="sm"
    title="新建文件"
    :icon="DocumentPlusIcon"
    top="7vh"
    :show-footer="false"
    destroy-on-close
    close-on-back
    @opened="focusFirstInput"
  >
    <el-form class="zf-dialog-form" label-position="top" @submit.prevent>
      <el-form-item label="文件类型">
        <el-select v-model="templateType" placeholder="请选择文件类型" class="w-full" size="large">
          <el-option
            v-for="opt in templateOptions"
            :key="opt.value"
            :label="opt.label"
            :value="opt.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="文件名称">
        <el-input
          ref="nameInputRef"
          v-model="name"
          placeholder="请输入文件名称（无需输入扩展名）"
          clearable
          maxlength="200"
          size="large"
          @keyup.enter="confirm"
        >
          <template #append>{{ extensionHint }}</template>
        </el-input>
      </el-form-item>

      <div class="flex items-center justify-between gap-3">
        <label for="new-file-auto-open" class="zf-dialog-form__label mb-0">创建后立即打开</label>
        <el-switch id="new-file-auto-open" v-model="autoOpen" />
      </div>
    </el-form>

    <template #footer="{ close }">
      <div class="flex justify-end gap-3">
        <el-button class="min-w-24" @click="close">取消</el-button>
        <el-button type="primary" class="min-w-24" :loading="loading" @click="confirm">
          创建文件
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import type { InputInstance } from 'element-plus'
import { computed, ref } from 'vue'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import DocumentPlusIcon from '~icons/heroicons/document-plus'
import useFileNewFile from '~/composables/file/file-operator/useFileNewFile'

const { visible, loading, name, templateType, autoOpen, confirm } = useFileNewFile()

const nameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => nameInputRef.value,
  () => visible.value
)

const templateOptions = [
  { label: '文本文档 (.txt)', value: 'TXT' },
  { label: 'Markdown (.md)', value: 'MARKDOWN' },
  { label: 'JSON (.json)', value: 'JSON' },
  { label: 'Word 文档 (.docx)', value: 'DOCX' },
  { label: 'Excel 表格 (.xlsx)', value: 'XLSX' },
  { label: 'PPT 演示 (.pptx)', value: 'PPTX' },
]

const extensionHint = computed(() => {
  const map: Record<string, string> = {
    TXT: '.txt',
    MARKDOWN: '.md',
    JSON: '.json',
    DOCX: '.docx',
    XLSX: '.xlsx',
    PPTX: '.pptx',
  }
  return map[templateType.value] || ''
})
</script>
