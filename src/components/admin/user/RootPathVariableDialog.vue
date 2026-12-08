<script setup lang="ts">
import { ref } from 'vue'
import {
  appendRootPathVariable,
  rootPathVariableOptions,
  type RootPathVariableName,
} from '~/utils/user-root-path-template'

const props = defineProps<{ modelValue: string }>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const visible = ref(false)
const draftPath = ref('')

const openDialog = () => {
  draftPath.value = props.modelValue
  visible.value = true
}

const selectVariable = (name: RootPathVariableName) => {
  draftPath.value = appendRootPathVariable(draftPath.value, name)
}

const confirm = () => {
  emit('update:modelValue', draftPath.value)
  visible.value = false
}
</script>

<template>
  <span class="inline-flex items-center">
    <button
      type="button"
      class="flex items-center gap-0.5 rounded-zf-sm px-1 py-0.5 text-xs text-secondary transition-colors hover:bg-zf-hover hover:text-zp"
      aria-label="插入目录变量"
      @click.stop="openDialog"
    >
      变量
      <i-heroicons-plus class="h-3 w-3" />
    </button>
  </span>
  <ZDialog
    v-model="visible"
    :auto-full-screen="false"
    title="插入目录变量"
    size="xs"
    dialog-class="zf-dialog-max-w-95"
    append-to-body
  >
    <div class="space-y-4">
      <div class="space-y-1.5">
        <div class="text-sm font-medium text-primary">授予根目录</div>
        <el-input v-model="draftPath" aria-label="授予根目录" placeholder="请输入授予根目录" />
      </div>
      <div>
        <div class="mb-2 text-sm font-medium text-primary">可用变量</div>
        <div class="space-y-2">
          <button
            v-for="option in rootPathVariableOptions"
            :key="option.name"
            type="button"
            class="flex w-full items-center justify-between rounded-zf-sm border border-border px-3 py-2.5 text-left transition-colors hover:border-zp hover:bg-zf-hover"
            @click="selectVariable(option.name)"
          >
            <span class="font-mono text-sm text-primary">{{ option.token }}</span>
            <span class="text-xs text-secondary">{{ option.label }}</span>
          </button>
        </div>
      </div>
    </div>
    <template #footer="{ close }">
      <el-button @click="close">取消</el-button>
      <el-button type="primary" @click="confirm">确认</el-button>
    </template>
  </ZDialog>
</template>
