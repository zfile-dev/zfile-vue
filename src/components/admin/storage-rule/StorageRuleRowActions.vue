<template>
  <slot name="before"></slot>
  <button
    type="button"
    class="zf-btn-action zf-admin-row-action zf-admin-row-action--primary"
    aria-label="编辑规则"
    @click="emit('edit')"
  >
    <PencilSquareIcon aria-hidden="true" />编辑
  </button>
  <button
    type="button"
    class="zf-btn-action zf-admin-row-action"
    aria-label="复制规则"
    title="复制规则"
    @click="emit('copy')"
  >
    <DocumentDuplicateIcon aria-hidden="true" />复制
  </button>
  <el-popconfirm
    title="确定删除该规则？"
    confirm-button-text="删除"
    confirm-button-type="danger"
    cancel-button-text="取消"
    @confirm="emit('delete')"
  >
    <template #reference>
      <button
        type="button"
        class="zf-btn-action zf-admin-row-action zf-admin-row-action--danger"
        aria-label="删除规则"
      >
        <TrashIcon aria-hidden="true" />删除
      </button>
    </template>
  </el-popconfirm>
</template>

<script setup lang="ts">
import DocumentDuplicateIcon from '~icons/heroicons/document-duplicate'
import PencilSquareIcon from '~icons/heroicons/pencil-square'
import TrashIcon from '~icons/heroicons/trash'

const emit = defineEmits<{
  edit: []
  copy: []
  delete: []
}>()
</script>
