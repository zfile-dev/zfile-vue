<template>
  <ZDialog
    close-on-click-modal
    :auto-full-screen="false"
    :model-value="visible"
    width="min(90%, 640px)"
    dialog-class="zf-manual-copy-dialog zf-dialog-max-h-80"
    top="7vh"
    close-on-back
    :show-footer="false"
    @opened="selectContent"
    @update:model-value="handleVisibleChange"
  >
    <template #header>
      <div class="flex min-w-0 items-center gap-3">
        <div class="zf-icon-tile zf-icon-tile--md zf-icon-tile--primary">
          <i-heroicons-clipboard-document-list class="h-5 w-5" />
        </div>
        <div class="min-w-0">
          <div class="truncate text-lg font-semibold text-primary">手动复制</div>
          <div class="mt-0.5 whitespace-normal text-xs leading-5 text-secondary">
            内容已自动选中，可直接使用系统复制快捷键
          </div>
        </div>
      </div>
    </template>

    <div class="space-y-4">
      <div class="zf-manual-copy-dialog__notice">
        <i-heroicons-information-circle class="mt-0.5 h-5 w-5 shrink-0 text-zp" />
        <p>浏览器权限或安全设置阻止了自动写入剪贴板，请在下方文本框中手动复制。</p>
      </div>

      <el-input
        ref="copyInputRef"
        :model-value="content"
        type="textarea"
        readonly
        resize="vertical"
        :autosize="{ minRows: 6, maxRows: 14 }"
        aria-label="待手动复制的内容"
        data-testid="manual-copy-content"
        class="zf-manual-copy-dialog__input"
        @focus="selectContent"
      />
    </div>

    <template #footer>
      <div class="flex justify-end gap-3">
        <el-button class="min-w-28" @click="selectContent">
          <i-heroicons-cursor-arrow-rays class="mr-1 h-4 w-4" />
          重新全选
        </el-button>
        <el-button type="primary" class="min-w-24" @click="close">完成</el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import type { InputInstance } from 'element-plus'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import { useManualCopyDialog } from '~/composables/useManualCopyDialog'

const copyInputRef = ref<InputInstance>()
const { visible, content, selectionVersion, close } = useManualCopyDialog()

const selectContent = async () => {
  await nextTick()
  copyInputRef.value?.focus()
  copyInputRef.value?.select()
}

const handleVisibleChange = (value: boolean) => {
  if (!value) {
    close()
  }
}

watch(selectionVersion, () => {
  if (visible.value) {
    void selectContent()
  }
})
</script>

<style scoped lang="scss">
.zf-manual-copy-dialog__notice {
  @apply flex gap-3 rounded-zf-lg border border-zp/20 bg-zp/5 p-4 text-sm leading-6 text-regular;
}

.zf-manual-copy-dialog__input {
  :deep(.el-textarea__inner) {
    padding: 16px;
    border-radius: var(--zf-radius-lg);
    background: var(--el-bg-color-page);
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    line-height: 1.65;
  }
}
</style>
