<template>
  <ZDialog
    v-model="dialogVisible"
    :auto-full-screen="false"
    :form-data="formData"
    append-to-body
    size="xs"
    dialog-class="zf-dialog-max-w-95"
    title="复制用户及权限"
    @opened="focusFirstInput"
  >
    <el-form
      ref="userCopyFormRef"
      :model="formData"
      :rules="rules"
      :validate-on-rule-change="false"
      label-position="top"
      status-icon
      class="zf-dialog-form"
      @submit.prevent
    >
      <el-form-item label="新用户名称" prop="toUsername">
        <el-input ref="nameInputRef" v-model="formData.toUsername" placeholder="请输入新用户名称" />
      </el-form-item>

      <el-form-item label="新用户昵称" prop="toNickname">
        <el-input v-model="formData.toNickname" placeholder="请输入新用户昵称" />
      </el-form-item>

      <el-form-item label="新用户密码">
        <el-input v-model="formData.toPassword" placeholder="请输入新用户密码" />
        <PasswordStrengthIndicator
          :password="formData.toPassword"
          :min-level="minStrength"
          :min-length="minLength"
        />
        <div class="text-xs text-placeholder">如不填写，则从源用户复制密码</div>
      </el-form-item>
    </el-form>
    <template #footer="{ close }">
      <el-button @click="close">取消</el-button>
      <el-button type="primary" :loading="saveLoading" @click="handleSubmit">确定</el-button>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import useUserCopy from '~/composables/admin/user/user-copy'
import PasswordStrengthIndicator from '~/components/common/PasswordStrengthIndicator.vue'
import { getPasswordRuleError } from '~/utils/password-strength'
const { dialogVisible, saveLoading, formData, rules, userCopyFormRef, submitForm } = useUserCopy()

const nameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => nameInputRef.value,
  () => dialogVisible.value
)

const emit = defineEmits(['close'])

import usePasswordPolicy from '~/composables/usePasswordPolicy'
const { minStrength, minLength } = usePasswordPolicy()

const toast = useToast()

// 密码留空表示沿用源用户的密码。
const handleSubmit = () => {
  const pwdErr = getPasswordRuleError(formData.toPassword, minStrength.value, minLength.value)
  if (pwdErr) {
    toast.error(pwdErr)
    return
  }
  submitForm(emit)
}
</script>
