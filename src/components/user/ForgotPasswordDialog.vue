<template>
  <ZDialog
    v-model="visible"
    :form-data="form"
    close-on-back
    class="zf-dialog--mobile-90"
    dialog-class="zf-forgot-password-dialog zf-dialog-max-h-80"
    size="sm"
    top="5vh"
    title="找回密码"
    subtitle="验证账号邮箱后重新设置登录密码"
    :icon="KeyIcon"
    :loading="submitting"
    :show-footer="false"
    @opened="focusFirstInput"
  >
    <div class="zf-forgot-password-dialog__notice">
      <i-heroicons-shield-check class="mt-0.5 h-5 w-5 shrink-0 text-zp" />
      <p>如果账号存在且绑定了已验证邮箱，系统会向该邮箱发送验证码。</p>
    </div>

    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      class="zf-dialog-form"
      @submit.prevent
    >
      <el-form-item label="用户名或邮箱" prop="identifier">
        <el-input
          ref="firstInputRef"
          v-model.trim="form.identifier"
          autocomplete="username"
          placeholder="请输入用户名或已绑定邮箱"
          size="large"
        />
      </el-form-item>
      <el-form-item label="邮箱验证码" prop="code">
        <div class="flex w-full gap-3">
          <el-input
            v-model.trim="form.code"
            maxlength="16"
            placeholder="请输入验证码"
            size="large"
          />
          <el-button
            class="zf-email-code-button"
            size="large"
            :disabled="countdown > 0"
            :loading="sending"
            @click="sendCode"
          >
            {{ countdown > 0 ? `${countdown}s` : '发送验证码' }}
          </el-button>
        </div>
      </el-form-item>
      <el-form-item label="新密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          show-password
          autocomplete="new-password"
          placeholder="请输入新的登录密码"
          size="large"
        />
        <PasswordStrengthIndicator
          :password="form.password"
          :min-level="minStrength"
          :min-length="minLength"
        />
      </el-form-item>
      <el-form-item label="确认新密码" prop="confirmPassword">
        <el-input
          v-model="form.confirmPassword"
          type="password"
          show-password
          autocomplete="new-password"
          placeholder="请再次输入新的登录密码"
          size="large"
        />
      </el-form-item>
    </el-form>

    <template #footer="{ close }">
      <div class="flex justify-end gap-3">
        <el-button class="min-w-24" :disabled="submitting" @click="close">取消</el-button>
        <el-button type="primary" class="min-w-24" :loading="submitting" @click="submit">
          重置密码
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import useDialogFn from '~/components/common/dialog/useDialogWithForm'
import PasswordStrengthIndicator from '~/components/common/PasswordStrengthIndicator.vue'
import usePasswordPolicy from '~/composables/usePasswordPolicy'
import { createConfirmPasswordRule, createPasswordStrengthRule } from '~/utils/password-strength'
import { confirmPasswordResetReq, requestPasswordResetCodeReq } from '~/api/home/user'
import { useCodeCountdown } from '~/composables/auth/useCodeCountdown'
import KeyIcon from '~icons/heroicons/key'

const props = defineProps<{ entry?: string }>()
const emit = defineEmits<{ success: [] }>()
const toast = useToast()
const { minStrength, minLength } = usePasswordPolicy()
const formRef = ref()
const { visible, closeDialog, openDialog } = useDialogFn(formRef)
const firstInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => firstInputRef.value,
  () => visible.value
)

const sending = ref(false)
const submitting = ref(false)
const { countdown, startCountdown } = useCodeCountdown()
const form = reactive({ identifier: '', code: '', password: '', confirmPassword: '' })
const rules = {
  identifier: [{ required: true, message: '请输入用户名或邮箱', trigger: 'blur' }],
  code: [{ required: true, message: '请输入邮箱验证码', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    createPasswordStrengthRule(
      () => minStrength.value,
      () => minLength.value
    ),
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    createConfirmPasswordRule(() => form.password, 'blur'),
  ],
}

const sendCode = async () => {
  if (!(await formRef.value?.validateField('identifier').catch(() => false))) return
  sending.value = true
  try {
    await requestPasswordResetCodeReq({ identifier: form.identifier, entry: props.entry })
    toast.success('请求已受理。若账号存在且已绑定可用邮箱，验证码将发送至该邮箱')
    startCountdown()
  } finally {
    sending.value = false
  }
}

const submit = async () => {
  if (!(await formRef.value?.validate().catch(() => false))) return
  submitting.value = true
  try {
    await confirmPasswordResetReq({ ...form, entry: props.entry })
    toast.success('密码重置成功，请使用新密码登录')
    closeDialog()
    emit('success')
  } finally {
    submitting.value = false
  }
}

defineExpose({ openDialog, closeDialog })
</script>

<style scoped>
.zf-forgot-password-dialog__notice {
  @apply mb-6 flex gap-3 rounded-zf-lg border border-zp/20 bg-zp/5 p-4 text-sm leading-6 text-regular;
}
</style>
