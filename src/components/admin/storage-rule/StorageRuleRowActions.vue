<template>
  <slot name="before"></slot>
  <el-button
    type="primary"
    :link="variant === 'table'"
    :size="buttonSize"
    :icon="PencilSquareIcon"
    aria-label="编辑规则"
    @click="emit('edit')"
  />
  <el-button
    type="primary"
    :link="variant === 'table'"
    :size="buttonSize"
    :icon="DocumentDuplicateIcon"
    aria-label="复制规则"
    title="复制规则"
    @click="emit('copy')"
  />
  <el-popconfirm
    title="确定删除该规则？"
    confirm-button-text="删除"
    confirm-button-type="danger"
    cancel-button-text="取消"
    @confirm="emit('delete')"
  >
    <template #reference>
      <el-button
        type="danger"
        :link="variant === 'table'"
        :size="buttonSize"
        :icon="TrashIcon"
        aria-label="删除规则"
      />
    </template>
  </el-popconfirm>
</template>

<script setup lang="ts">
import DocumentDuplicateIcon from '~icons/heroicons/document-duplicate'
import PencilSquareIcon from '~icons/heroicons/pencil-square'
import TrashIcon from '~icons/heroicons/trash'

const props = withDefaults(defineProps<{ variant?: 'table' | 'card' }>(), { variant: 'table' })

const emit = defineEmits<{
  edit: []
  copy: []
  delete: []
}>()

const buttonSize = computed(() => (props.variant === 'card' ? 'small' : undefined))
</script>
