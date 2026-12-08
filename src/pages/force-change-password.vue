<template>
  <div class="fixed inset-0 z-modal flex items-center justify-center bg-page px-4">
    <AuthCard>
      <div class="mb-6 flex items-center gap-3">
        <div class="zf-icon-tile zf-icon-tile--base zf-icon-tile--warning">
          <i-heroicons-exclamation-triangle class="h-5 w-5" aria-hidden="true" />
        </div>
        <AuthHeading
          tag="h1"
          align="start"
          title="密码已过期"
          description="为了账号安全，请先修改密码后再继续使用"
        />
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        size="large"
        status-icon
        @keyup.enter="submitForm"
      >
        <el-form-item label="原密码" prop="oldPassword">
          <el-input
            ref="oldPasswordInputRef"
            v-model="form.oldPassword"
            type="password"
            show-password
            autocomplete="current-password"
            placeholder="请输入当前登录密码"
            :disabled="submitting"
          />
        </el-form-item>

        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="form.newPassword"
            type="password"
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
            show-password
            autocomplete="new-password"
            placeholder="请再次输入新的登录密码"
            :disabled="submitting"
          />
        </el-form-item>
      </el-form>

      <div class="mt-2 space-y-3">
        <el-button type="primary" class="zf-btn-hero" :loading="submitting" @click="submitForm">
          修改并继续
        </el-button>
        <div class="text-center">
          <el-button text :disabled="submitting" @click="handleLogout">退出登录</el-button>
        </div>
      </div>
    </AuthCard>
  </div>
</template>

<script setup lang="ts">
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import { ElButton, ElForm, ElFormItem, ElInput } from 'element-plus'
import type { InputInstance, FormInstance } from 'element-plus'
import { logoutReq, updatePwdReq } from '~/api/home/user'
import PasswordStrengthIndicator from '~/components/common/PasswordStrengthIndicator.vue'
import AuthCard from '~/components/auth/AuthCard.vue'
import AuthHeading from '~/components/auth/AuthHeading.vue'
import { loadGlobalSiteConfigReq } from '~/api/home/home'
import { createConfirmPasswordRule, createPasswordStrengthRule } from '~/utils/password-strength'
import { clearToken } from '~/utils/auth'
import { sanitizeSameOriginRedirect } from '~/utils/login-redirect'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const minStrength = ref(0)
const minLength = ref(8)
onMounted(() => {
  loadGlobalSiteConfigReq(false)
    .then((res) => {
      minStrength.value = res.data?.passwordMinStrength ?? 0
      minLength.value = res.data?.passwordMinLength ?? 8
    })
    .catch(() => {})
})

const formRef = ref<FormInstance>()
const oldPasswordInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(() => oldPasswordInputRef.value)
onMounted(focusFirstInput)

const submitting = ref(false)
const form = ref({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const rules = ref({
  oldPassword: [{ required: true, message: '请输入原密码', trigger: ['change', 'blur'] }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: ['change', 'blur'] },
    createPasswordStrengthRule(
      () => minStrength.value,
      () => minLength.value
    ),
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: ['change', 'blur'] },
    createConfirmPasswordRule(() => form.value.newPassword),
  ],
})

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
    const redirect = sanitizeSameOriginRedirect(route.query.redirect) || '/'
    // 全量刷新，重新 bootstrap，确保以未过期状态加载应用
    window.location.href = redirect
  } finally {
    submitting.value = false
  }
}

const handleLogout = async () => {
  try {
    await logoutReq()
  } finally {
    clearToken()
    router.replace('/login')
  }
}
</script>
