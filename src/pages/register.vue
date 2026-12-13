<template>
  <AuthSplitLayout :hero-title="'创建账号\n访问共享存储'">
    <template #rightHeader>
      <AuthHeading title="创建账号" />
    </template>

    <el-skeleton v-if="registrationConfigLoading" :rows="8" animated />

    <el-form
      v-else-if="config.registrationEnabled"
      ref="formRef"
      :model="form"
      :rules="rules"
      size="large"
      class="space-y-3"
      @submit.prevent="submit"
    >
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <el-form-item prop="username">
          <div class="w-full">
            <label class="zf-field-label" for="register-username">用户名</label>
            <el-input
              id="register-username"
              ref="usernameInputRef"
              v-model.trim="form.username"
              autocomplete="username"
              placeholder="请输入登录用户名"
            />
          </div>
        </el-form-item>

        <el-form-item prop="nickname">
          <div class="w-full">
            <label class="zf-field-label" for="register-nickname">昵称</label>
            <el-input
              id="register-nickname"
              v-model.trim="form.nickname"
              placeholder="留空时使用用户名"
            />
          </div>
        </el-form-item>
      </div>

      <el-form-item v-if="config.registrationEmailVerificationEnabled" prop="email">
        <div class="w-full">
          <label class="zf-field-label" for="register-email">邮箱</label>
          <el-input
            id="register-email"
            v-model.trim="form.email"
            autocomplete="email"
            placeholder="name@example.com"
          />
        </div>
      </el-form-item>

      <el-form-item
        v-if="showSecurityVerification && config.registrationImageCaptchaEnabled"
        prop="captchaCode"
      >
        <div class="w-full">
          <label class="zf-field-label" for="register-captcha">图形验证码</label>
          <div class="flex gap-2">
            <el-input
              id="register-captcha"
              v-model.trim="form.captchaCode"
              autocomplete="off"
              placeholder="请输入图形验证码"
            />
            <CaptchaImageButton
              :src="captchaData.imgBase64"
              :loading="captchaLoading"
              @refresh="loadCaptcha"
            />
          </div>
        </div>
      </el-form-item>

      <el-form-item
        v-if="showSecurityVerification && config.registrationTurnstileEnabled"
        prop="turnstileToken"
      >
        <div class="w-full">
          <label class="zf-field-label">人机验证</label>
          <AuthTurnstileField
            :error="turnstileError"
            :loading="turnstileLoading"
            :widget-size="turnstileWidgetSize"
            @retry="retryTurnstile"
          >
            <template #default="{ containerClass }">
              <div ref="turnstileContainerRef" :class="containerClass"></div>
            </template>
          </AuthTurnstileField>
        </div>
      </el-form-item>

      <el-form-item v-if="config.registrationEmailVerificationEnabled" prop="emailCode">
        <div class="w-full">
          <label class="zf-field-label" for="register-email-code">邮箱验证码</label>
          <div class="flex gap-2">
            <el-input
              id="register-email-code"
              v-model.trim="form.emailCode"
              inputmode="numeric"
              placeholder="6 位验证码"
            />
            <el-button
              class="zf-email-code-button"
              :loading="sendingCode"
              :disabled="countdown > 0"
              @click="sendCode"
            >
              {{ countdown > 0 ? `${countdown}s` : '发送验证码' }}
            </el-button>
          </div>
        </div>
      </el-form-item>

      <el-form-item v-if="config.registrationInviteRequired" prop="inviteCode">
        <div class="w-full">
          <label class="zf-field-label" for="register-invite-code">邀请码</label>
          <el-input
            id="register-invite-code"
            v-model.trim="form.inviteCode"
            placeholder="请输入管理员提供的邀请码"
          />
        </div>
      </el-form-item>

      <div class="grid grid-cols-1 items-start gap-3 sm:grid-cols-2">
        <el-form-item prop="password">
          <div class="w-full">
            <label class="zf-field-label" for="register-password">密码</label>
            <el-input
              id="register-password"
              v-model="form.password"
              type="password"
              show-password
              autocomplete="new-password"
            />
            <PasswordStrengthIndicator
              :password="form.password"
              :min-level="minStrength"
              :min-length="minLength"
            />
          </div>
        </el-form-item>

        <el-form-item prop="confirmPassword">
          <div class="w-full">
            <label class="zf-field-label" for="register-confirm-password">确认密码</label>
            <el-input
              id="register-confirm-password"
              v-model="form.confirmPassword"
              type="password"
              show-password
              autocomplete="new-password"
            />
          </div>
        </el-form-item>
      </div>

      <el-button native-type="submit" type="primary" class="zf-btn-hero" :loading="submitting">
        注册
      </el-button>

      <div class="text-center text-sm text-secondary">
        已有账号？
        <router-link :to="loginPath" class="font-medium text-zp hover:underline"
          >返回登录</router-link
        >
      </div>
    </el-form>

    <ZEmptyState
      v-else-if="registrationConfigLoadFailed"
      illustration="error"
      label="注册配置加载失败"
      description="请检查网络连接后重试。"
    >
      <el-button type="primary" @click="loadRegistrationConfig">重新加载</el-button>
    </ZEmptyState>
    <ZEmptyState
      v-else
      illustration="registration-closed"
      label="暂未开放注册"
      description="请联系站点管理员获取账号。"
    >
      <el-button type="primary" @click="router.replace(loginPath)">返回登录</el-button>
    </ZEmptyState>

    <template #footer>
      <AuthFooter />
    </template>
  </AuthSplitLayout>
</template>

<script setup lang="ts">
import ZEmptyState from '~/components/ZEmptyState.vue'
import { focusInvalidInput, useInputAutofocus } from '~/composables/useInputAutofocus'
import type { InputInstance, FormInstance, FormRules } from 'element-plus'
import AuthFooter from '~/components/auth/AuthFooter.vue'
import AuthHeading from '~/components/auth/AuthHeading.vue'
import AuthTurnstileField from '~/components/auth/AuthTurnstileField.vue'
import CaptchaImageButton from '~/components/auth/CaptchaImageButton.vue'
import { useCodeCountdown } from '~/composables/auth/useCodeCountdown'
import PasswordStrengthIndicator from '~/components/common/PasswordStrengthIndicator.vue'
import { loadGlobalSiteConfigReq } from '~/api/home/home'
import {
  loadRegistrationCaptchaReq,
  loadPublicRegistrationConfigReq,
  registerUserReq,
  sendRegistrationEmailCodeReq,
  type RegisterUserResultVO,
  type RootDirectoryFailureVO,
} from '~/api/home/registration'
import type { RegistrationConfigVO } from '~/api/admin/admin-registration'
import useStorageConfigStore from '~/stores/storage-config'
import useCustomCode from '~/composables/useCustomCode'
import useTurnstile from '~/composables/auth/useTurnstile'
import { createConfirmPasswordRule, getPasswordRuleError } from '~/utils/password-strength'
import usePasswordPolicy from '~/composables/usePasswordPolicy'
import MessageBox from '~/components/messageBox/messageBox'
import { escapeHtml } from '~/utils/html'
import { formatLocalDateTime } from '~/utils/models/time'

const toast = useToast()
const route = useRoute()
const router = useRouter()
const storageConfigStore = useStorageConfigStore()
const customCodeConfig = shallowRef<{ loginCustomCss?: string; loginCustomJs?: string }>()
useCustomCode(
  'login',
  () => customCodeConfig.value?.loginCustomCss,
  () => customCodeConfig.value?.loginCustomJs
)
const entry = computed(() =>
  typeof route.params.entry === 'string' ? route.params.entry.trim() : ''
)
const loginPath = computed(() =>
  entry.value ? `/login/${encodeURIComponent(entry.value)}` : '/login'
)
const formRef = ref<FormInstance>()
const usernameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(
  () => usernameInputRef.value,
  () => !registrationConfigLoading.value && config.registrationEnabled
)
watch(usernameInputRef, (input) => {
  if (input) void focusFirstInput()
})
const registrationConfigLoading = ref(true)
const registrationConfigLoadFailed = ref(false)
const submitting = ref(false)
const sendingCode = ref(false)
const { countdown, startCountdown } = useCodeCountdown()
const emailSecurityEmail = ref('')

const config = reactive<RegistrationConfigVO>({
  registrationEnabled: false,
  registrationEmailVerificationEnabled: false,
  registrationInviteRequired: false,
  registrationImageCaptchaEnabled: false,
  registrationTurnstileEnabled: false,
  registrationTurnstileSiteKey: '',
  registrationEmailCodeExpireMinutes: 10,
  registrationEmailCodeResendSeconds: 60,
})
const form = reactive({
  username: '',
  nickname: '',
  email: '',
  emailCode: '',
  inviteCode: '',
  password: '',
  confirmPassword: '',
  captchaCode: '',
  captchaUUID: '',
  turnstileToken: '',
})
const captchaData = reactive({ imgBase64: '', uuid: '' })
const captchaLoading = ref(false)
const turnstileContainerRef = ref<HTMLElement>()
const {
  turnstileToken,
  turnstileLoading,
  turnstileError,
  turnstileWidgetSize,
  renderTurnstile,
  resetTurnstile,
  retryTurnstile,
  removeTurnstile,
  cleanup: cleanupTurnstile,
} = useTurnstile(turnstileContainerRef, 'register')
const { minStrength, minLength } = usePasswordPolicy()
const hasSecurityVerification = computed(
  () => config.registrationImageCaptchaEnabled || config.registrationTurnstileEnabled
)
const normalizedEmail = computed(() => form.email.trim().toLowerCase())
const emailSecurityCompleted = computed(
  () =>
    !!emailSecurityEmail.value && normalizedEmail.value === emailSecurityEmail.value.toLowerCase()
)
const securityRequiredForRegistration = computed(
  () => hasSecurityVerification.value && !config.registrationEmailVerificationEnabled
)
const securityRequiredForEmailSend = computed(
  () =>
    hasSecurityVerification.value &&
    config.registrationEmailVerificationEnabled &&
    !emailSecurityCompleted.value
)
const showSecurityVerification = computed(
  () => securityRequiredForRegistration.value || securityRequiredForEmailSend.value
)

const rules = computed<FormRules>(() => ({
  username: [
    { required: true, message: '请输入用户名' },
    { min: 2, max: 255, message: '用户名长度应为 2 到 255 个字符' },
  ],
  email: config.registrationEmailVerificationEnabled
    ? [
        { required: true, message: '请输入邮箱' },
        { type: 'email', message: '邮箱格式不正确' },
      ]
    : [],
  emailCode: config.registrationEmailVerificationEnabled
    ? [{ required: true, message: '请输入邮箱验证码' }]
    : [],
  inviteCode: config.registrationInviteRequired
    ? [{ required: true, message: '请输入邀请码' }]
    : [],
  password: [{ required: true, message: '请输入密码' }],
  confirmPassword: [
    { required: true, message: '请再次输入密码' },
    createConfirmPasswordRule(() => form.password),
  ],
  captchaCode:
    securityRequiredForRegistration.value && config.registrationImageCaptchaEnabled
      ? [{ required: true, message: '请输入图形验证码' }]
      : [],
  turnstileToken:
    securityRequiredForRegistration.value && config.registrationTurnstileEnabled
      ? [{ required: true, message: '请完成人机验证' }]
      : [],
}))

watch(turnstileToken, (value) => {
  form.turnstileToken = value || ''
  if (value) formRef.value?.clearValidate(['turnstileToken'])
})

const loadCaptcha = async () => {
  if (!showSecurityVerification.value || !config.registrationImageCaptchaEnabled) return
  captchaLoading.value = true
  try {
    const res = await loadRegistrationCaptchaReq(entry.value)
    Object.assign(captchaData, res.data)
    form.captchaUUID = res.data.uuid
    form.captchaCode = ''
  } finally {
    captchaLoading.value = false
  }
}

const resetSecurityVerification = async () => {
  try {
    if (!showSecurityVerification.value) return
    if (config.registrationImageCaptchaEnabled) await loadCaptcha()
    if (config.registrationTurnstileEnabled) await resetTurnstile()
  } catch (error) {
    console.error('[Registration] 刷新人机验证失败:', error)
  }
}

const initializeSecurityVerification = async () => {
  if (!showSecurityVerification.value) return
  await nextTick()
  if (config.registrationImageCaptchaEnabled) await loadCaptcha()
  if (config.registrationTurnstileEnabled && config.registrationTurnstileSiteKey) {
    await renderTurnstile(config.registrationTurnstileSiteKey)
  }
}

const clearSecurityVerification = async () => {
  form.captchaCode = ''
  form.captchaUUID = ''
  form.turnstileToken = ''
  Object.assign(captchaData, { imgBase64: '', uuid: '' })
  if (config.registrationTurnstileEnabled) await removeTurnstile()
}

watch(
  () => form.email,
  async () => {
    if (!emailSecurityEmail.value || emailSecurityCompleted.value) return
    emailSecurityEmail.value = ''
    form.emailCode = ''
    await initializeSecurityVerification()
  }
)

const sendCode = async () => {
  if (!form.email) {
    toast.warning('请先输入邮箱')
    return
  }
  if (
    !(await formRef.value
      ?.validateField(['email'])
      .then(() => true)
      .catch(() => false))
  )
    return
  if (emailSecurityCompleted.value && hasSecurityVerification.value) {
    emailSecurityEmail.value = ''
    await initializeSecurityVerification()
    toast.warning('重新发送前请再次完成人机验证')
    return
  }
  if (config.registrationImageCaptchaEnabled && !form.captchaCode) {
    toast.warning('请输入图形验证码')
    return
  }
  if (config.registrationTurnstileEnabled && !form.turnstileToken) {
    toast.warning('请完成人机验证')
    return
  }
  sendingCode.value = true
  let success = false
  try {
    await sendRegistrationEmailCodeReq({
      email: form.email,
      entry: entry.value,
      captchaCode: form.captchaCode,
      captchaUUID: form.captchaUUID,
      turnstileToken: form.turnstileToken,
    })
    success = true
    emailSecurityEmail.value = normalizedEmail.value
    toast.success('验证码已发送')
    startCountdown(config.registrationEmailCodeResendSeconds)
  } finally {
    sendingCode.value = false
    if (success) {
      await clearSecurityVerification()
    } else {
      await resetSecurityVerification()
    }
  }
}

const submit = async () => {
  if (!(await formRef.value?.validate().catch(() => false))) {
    if (formRef.value) await focusInvalidInput(formRef.value)
    return
  }
  const passwordError = getPasswordRuleError(form.password, minStrength.value, minLength.value)
  if (passwordError) {
    toast.error(passwordError)
    return
  }
  submitting.value = true
  let success = false
  try {
    const { data } = await registerUserReq({ ...form, entry: entry.value })
    success = true
    const failures = data.rootDirectoryFailures ?? []
    if (failures.length > 0) {
      await alertRootDirectoryFailures(data, failures)
    } else {
      toast.success('注册成功，请登录')
    }
    router.replace({ path: loginPath.value, query: { username: form.username } })
  } finally {
    submitting.value = false
    if (!success) await resetSecurityVerification()
  }
}

const alertRootDirectoryFailures = (
  result: RegisterUserResultVO,
  failures: RootDirectoryFailureVO[]
) => {
  const storageNames = failures
    .map((item) => `<b>${escapeHtml(item.storageName || `存储源 #${item.storageId}`)}</b>`)
    .join('、')
  const message = [
    '账号已注册成功，但以下存储源的用户目录创建失败，可能无法正常使用：',
    storageNames,
    `用户名：${escapeHtml(result.username)}（ID ${result.userId}）`,
    `时间：${formatLocalDateTime(new Date())}`,
    '请截图此提示并联系管理员处理。',
  ].join('<br>')
  return MessageBox.alert(message, '用户目录创建失败', {
    type: 'warning',
    confirmButtonText: '我已截图，去登录',
    dangerouslyUseHTMLString: true,
    closeOnClickModal: false,
    closeOnPressEscape: false,
    closeOnBack: false,
  }).catch(() => undefined)
}

const loadRegistrationConfig = async () => {
  registrationConfigLoading.value = true
  registrationConfigLoadFailed.value = false
  try {
    const [registrationRes, globalRes] = await Promise.all([
      loadPublicRegistrationConfigReq(entry.value),
      loadGlobalSiteConfigReq(false).catch(() => null),
    ])
    Object.assign(config, registrationRes.data)
    if (globalRes?.data) {
      storageConfigStore.updateGlobalConfig(globalRes.data)
      customCodeConfig.value = globalRes.data
    }
  } catch {
    registrationConfigLoadFailed.value = true
    return
  } finally {
    registrationConfigLoading.value = false
  }
  try {
    await initializeSecurityVerification()
  } catch (error) {
    console.error('[Registration] 初始化人机验证失败:', error)
  }
}

onMounted(() => {
  void loadRegistrationConfig()
})

onUnmounted(() => {
  cleanupTurnstile()
})
</script>
