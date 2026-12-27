<template>
  <ZDialog
    v-model="visible"
    :form-data="form"
    :form-loading="emailLoading"
    close-on-back
    class="zf-dialog--mobile-90"
    dialog-class="zf-email-manage-dialog"
    size="sm"
    :loading="submitting"
    :show-footer="false"
    title="邮箱管理"
    subtitle="用于安全验证、通知和账号找回"
    :icon="EnvelopeIcon"
    @open="prepareEmailLoad"
    @opened="loadEmail"
  >
    <section v-if="emailLoading" class="zf-email-manage-dialog__current h-[104px]" aria-busy="true">
      <el-skeleton :rows="2" animated />
    </section>

    <div
      v-else-if="loadFailed"
      class="mb-4 flex items-center gap-2 text-sm text-secondary"
      role="alert"
    >
      邮箱状态加载失败
      <el-button link type="primary" @click="loadEmail">重试</el-button>
    </div>
    <section v-else-if="currentEmail" class="zf-email-manage-dialog__current">
      <span class="zf-email-manage-dialog__current-icon">
        <i-heroicons-check-badge v-if="emailVerified" class="h-5 w-5" />
        <i-heroicons-exclamation-circle v-else class="h-5 w-5" />
      </span>
      <span class="min-w-0 flex-1">
        <strong>{{ emailVerified ? '当前邮箱已验证' : '当前邮箱尚未验证' }}</strong>
        <small class="truncate" :title="currentEmail">{{ currentEmail }}</small>
      </span>
      <el-tag :type="emailVerified ? 'success' : 'warning'" effect="light" round>
        {{ emailVerified ? '已验证' : '待验证' }}
      </el-tag>
    </section>

    <section v-if="pendingEmail" class="zf-tone--warning mb-6 rounded-zf-lg border p-4 text-sm">
      <strong class="block text-warning">SSO 邮箱待验证</strong>
      <span class="mt-1 block truncate text-secondary" :title="pendingEmail">{{
        pendingEmail
      }}</span>
      <span class="mt-1 block text-xs text-secondary">验证后将绑定为账号邮箱。</span>
    </section>

    <el-form
      ref="formRef"
      :disabled="emailLoading || loadFailed"
      :model="form"
      :rules="rules"
      label-position="top"
      class="zf-dialog-form"
      @submit.prevent
    >
      <el-form-item label="新邮箱" prop="email">
        <el-input
          ref="emailInputRef"
          v-model.trim="form.email"
          autocomplete="email"
          placeholder="name@example.com"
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
      <el-form-item
        v-if="hasPassword"
        label="当前密码"
        prop="currentPassword"
        :required="hasPassword"
      >
        <el-input
          v-model="form.currentPassword"
          type="password"
          show-password
          autocomplete="current-password"
          placeholder="请输入当前密码"
          size="large"
        />
      </el-form-item>
    </el-form>

    <template #footer="{ close }">
      <div class="flex justify-end gap-3">
        <el-button class="min-w-24" :disabled="submitting" @click="close">取消</el-button>
        <el-button
          type="primary"
          class="min-w-24"
          :disabled="emailLoading || loadFailed"
          :loading="submitting"
          @click="submit"
        >
          保存邮箱
        </el-button>
      </div>
    </template>
  </ZDialog>
</template>

<script setup lang="ts">
defineOptions({ name: 'EmailManagementDialog' })

import { useInputAutofocus } from '~/composables/useInputAutofocus'
import type { InputInstance, FormRules } from 'element-plus'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
import useDialogFn from '~/components/common/dialog/useDialogWithForm'
import { bindEmailReq, getCurrentUserEmailReq, sendBindEmailCodeReq } from '~/api/home/user'
import { useCodeCountdown } from '~/composables/auth/useCodeCountdown'
import EnvelopeIcon from '~icons/heroicons/envelope'

const emit = defineEmits<{ change: [] }>()
const toast = useToast()
const formRef = ref()
const { visible, closeDialog, openDialog } = useDialogFn(formRef)
const emailInputRef = ref<InputInstance>()
const focusEmailInput = useInputAutofocus(
  () => emailInputRef.value,
  () => visible.value
)
const currentEmail = ref('')
const pendingEmail = ref('')
const emailVerified = ref(false)
const hasPassword = ref(false)
const emailLoading = ref(true)
const loadFailed = ref(false)
const sending = ref(false)
const submitting = ref(false)
const { countdown, startCountdown } = useCodeCountdown()

const form = reactive({ email: '', code: '', currentPassword: '' })
const rules: FormRules = {
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' },
  ],
  code: [{ required: true, message: '请输入邮箱验证码', trigger: 'blur' }],
  currentPassword: [
    {
      validator: (_rule, value, callback) => {
        if (hasPassword.value && !value) {
          callback(new Error('请输入当前密码'))
          return
        }
        callback()
      },
      trigger: 'blur',
    },
  ],
}

const loadEmail = async () => {
  loadFailed.value = false
  const previousFocus = document.activeElement
  emailLoading.value = true
  try {
    const res = await getCurrentUserEmailReq()
    currentEmail.value = res.data?.email || ''
    pendingEmail.value = res.data?.pendingEmail || ''
    emailVerified.value = res.data?.emailVerified === true
    hasPassword.value = res.data?.hasPassword === true
    form.email = pendingEmail.value || currentEmail.value
  } catch {
    loadFailed.value = true
  } finally {
    emailLoading.value = false
  }
  if (document.activeElement === previousFocus) void focusEmailInput()
}

const prepareEmailLoad = () => {
  emailLoading.value = true
  currentEmail.value = ''
  pendingEmail.value = ''
  emailVerified.value = false
  hasPassword.value = false
  form.email = ''
}

const sendCode = async () => {
  if (!(await formRef.value?.validateField('email').catch(() => false))) return
  if (isCurrentEmail()) {
    toast.warning('目标邮箱已是当前绑定邮箱，无需重复验证')
    return
  }
  sending.value = true
  try {
    await sendBindEmailCodeReq(form.email)
    toast.success('验证码已发送')
    startCountdown()
  } finally {
    sending.value = false
  }
}

const submit = async () => {
  if (!(await formRef.value?.validate().catch(() => false))) return
  if (isCurrentEmail()) {
    toast.warning('目标邮箱已是当前绑定邮箱，无需重复验证')
    return
  }
  submitting.value = true
  try {
    await bindEmailReq({ ...form })
    toast.success('邮箱绑定成功')
    closeDialog()
    emit('change')
  } finally {
    submitting.value = false
  }
}

const isCurrentEmail = () =>
  emailVerified.value &&
  Boolean(currentEmail.value) &&
  form.email.trim().toLowerCase() === currentEmail.value.toLowerCase()

defineExpose({ openDialog, closeDialog })
</script>

<style scoped lang="scss">
.zf-email-manage-dialog__current {
  @apply mb-6 flex items-center gap-3;

  strong {
    @apply block text-sm font-semibold text-primary;
  }

  small {
    @apply mt-1 block text-xs text-secondary;
  }
}

.zf-email-manage-dialog__current-icon {
  @apply flex h-10 w-10 shrink-0 items-center justify-center rounded-zf-md bg-surface text-zp shadow-sm;
}
</style>
