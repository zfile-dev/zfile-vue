<template>
  <ZDialog
    v-model="dialogVisible"
    :auto-full-screen="false"
    :form-data="formData"
    append-to-body
    size="xs"
    title="复制存储配置"
    @opened="focusFirstInput"
  >
    <el-form
      ref="storageCopyFormRef"
      :model="formData"
      :rules="rules"
      label-position="top"
      status-icon
      class="zf-dialog-form"
      @submit.prevent
    >
      <el-form-item label="新存储源名称" prop="toName">
        <el-input ref="nameInputRef" v-model="formData.toName" placeholder="请输入新存储源名称" />
      </el-form-item>

      <el-form-item label="新存储源别名" prop="toKey">
        <el-input v-model="formData.toKey" placeholder="请输入新存储源别名" />
      </el-form-item>
    </el-form>
    <template #footer="{ close }">
      <el-button @click="close">取消</el-button>
      <el-button type="primary" :loading="saveLoading" @click="submitForm(emit)">确定</el-button>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import useStorageCopy from '~/composables/admin/storage/storage-copy'
const { dialogVisible, saveLoading, formData, rules, storageCopyFormRef, submitForm } =
  useStorageCopy()

const nameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => nameInputRef.value,
  () => dialogVisible.value
)

const emit = defineEmits(['close'])
</script>
