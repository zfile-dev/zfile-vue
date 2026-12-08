<template>
  <ZDialog
    show-full-btn
    :model-value="modelValue"
    top="5vh"
    width="75%"
    dialog-class="zf-user-link-manager-dialog zf-dialog-fill"
    :show-footer="false"
    destroy-on-close
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template #header>
      <div class="flex items-center gap-2 font-semibold">
        <span>{{ title }}</span>
        <el-tag v-if="showTotal" size="small" type="info">{{ total }}</el-tag>
      </div>
    </template>

    <div class="zf-user-link-manager-dialog__content">
      <slot></slot>
    </div>
  </ZDialog>
</template>

<script setup lang="ts">
import ZDialog from '~/components/common/dialog/ZDialog.vue'

defineProps<{
  modelValue: boolean
  title: string
  total: number
  showTotal: boolean
}>()

const emit = defineEmits<{
  (_e: 'update:modelValue', _value: boolean): void
}>()
</script>

<style scoped>
.zf-user-link-manager-dialog__content {
  @apply flex min-h-0 flex-1 flex-col overflow-hidden;
}
</style>

<style>
.el-dialog.zf-user-link-manager-dialog {
  @apply w-11/12 sm:w-5/6 lg:w-3/4;
}
</style>
