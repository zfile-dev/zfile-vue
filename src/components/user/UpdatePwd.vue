<template>
  <ZDialog
    v-model="visible"
    :form-data="form"
    class="zf-dialog--mobile-90 zf-update-pwd-dialog"
    size="sm"
    :title="hasPassword === false ? '设置密码' : '修改密码'"
    :icon="ShieldCheckIcon"
    :loading="submitting"
    :show-footer="false"
    @opened="loadPasswordState"
    @closed="hasPassword = undefined"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      status-icon
      class="zf-dialog-form"
      @keyup.enter="submitForm"
    >
      <div v-if="hasPassword === false && username">
        <div class="mb-1 text-sm text-regular">ZFile 登录名</div>
        <div class="flex items-center gap-2">
          <span class="select-all break-all font-mono text-sm text-primary">{{ username }}</span>
          <ZCopyButton
            :text="username"
            label="登录名"
            size="md"
            @mousedown.prevent
            @keyup.enter.stop
          />
        </div>
        <p class="mt-1 text-xs text-secondary">设置后可用此登录名和密码登录。</p>
      </div>
      <el-form-item v-if="hasPassword" prop="oldPassword" :required="hasPassword">
        <template #label>原密码</template>
        <el-input
          ref="oldPasswordInputRef"
          v-model="form.oldPassword"
          type="password"
          size="large"
          show-password
          autocomplete="current-password"
          placeholder="请输入原密码"
          :disabled="submitting"
        />
      </el-form-item>

      <el-form-item label="新密码" prop="newPassword">
        <el-input
          ref="newPasswordInputRef"
          v-model="form.newPassword"
          type="password"
          size="large"
          show-password
          autocomplete="new-password"
          placeholder="请输入新的登录密码"
          :disabled="submitting"
        />
        <PasswordStrengthIndicator
          :password="form.newPassword"
          :min-level="minStrength"
          :min-length="minLength"
        />
      </el-form-item>

      <el-form-item label="确认新密码" prop="confirmPassword">
        <el-input
          v-model="form.confirmPassword"
          type="password"
          size="large"
          show-password
          autocomplete="new-password"
          placeholder="请再次输入新的登录密码"
          :disabled="submitting"
        />
      </el-form-item>
    </el-form>

    <template #footer="{ close }">
      <div class="flex justify-end gap-3">
        <el-button class="min-w-24" :disabled="submitting" @click="close">取消</el-button>
        <el-button type="primary" class="min-w-24" :loading="submitting" @click="submitForm">
          {{ hasPassword === false ? '设置密码' : '确认修改' }}
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import useStorageConfigStore from '~/stores/storage-config'
import ZCopyButton from '~/components/ZCopyButton.vue'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import { ElButton, ElForm, ElFormItem, ElInput } from 'element-plus'
import { getCurrentUserEmailReq, updatePwdReq } from '~/api/home/user'
import type { FormInstance, InputInstance } from 'element-plus'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import useDialogFn from '~/components/common/dialog/useDialogWithForm'
import PasswordStrengthIndicator from '~/components/common/PasswordStrengthIndicator.vue'
import usePasswordPolicy from '~/composables/usePasswordPolicy'
import { createConfirmPasswordRule, createPasswordStrengthRule } from '~/utils/password-strength'
import ShieldCheckIcon from '~icons/heroicons/shield-check'

const toast = useToast()

const { minStrength, minLength } = usePasswordPolicy()

const rules = ref({
  oldPassword: [
    {
      validator: (_rule: unknown, value: string, callback: (error?: Error) => void) => {
        if (hasPassword.value && !value) {
          callback(new Error('请输入原密码'))
          return
        }
        callback()
      },
      trigger: ['change', 'blur'],
    },
  ],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: ['change', 'blur'] },
    createPasswordStrengthRule(
      () => minStrength.value,
      () => minLength.value
    ),
  ],
  confirmPassword: [
    {
      required: true,
      message: '请再次输入新密码',
      trigger: ['change', 'blur'],
    },
    createConfirmPasswordRule(() => form.value.newPassword),
  ],
})

const formRef = ref<FormInstance>()
const oldPasswordInputRef = ref<InputInstance>()
const newPasswordInputRef = ref<InputInstance>()
const submitting = ref(false)
const storageConfigStore = useStorageConfigStore()
const username = computed(() => storageConfigStore.loginInfo.username)
const hasPassword = ref<boolean>()
let { visible, closeDialog, openDialog } = useDialogFn(formRef)

const form = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const focusFirstInput = useInputAutofocus(
  () => (hasPassword.value ? oldPasswordInputRef.value : newPasswordInputRef.value),
  () => visible.value
)

const loadPasswordState = async () => {
  const previousFocus = document.activeElement
  const res = await getCurrentUserEmailReq()
  hasPassword.value = res.data?.hasPassword
  if (document.activeElement === previousFocus) void focusFirstInput()
}

const submitForm = async () => {
  if (!formRef.value || submitting.value) {
    return
  }

  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) {
    return
  }

  submitting.value = true
  try {
    await updatePwdReq(form.value)
    toast.success('修改成功')
    closeDialog()
  } finally {
    submitting.value = false
  }
}

defineExpose({
  closeDialog,
  openDialog,
})
</script>
