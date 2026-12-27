<template>
  <main
    class="flex min-h-screen items-center justify-center bg-page py-8 max-[360px]:py-3"
    :class="showSecondFactor || status === 'bind_required' ? 'px-3 max-[343px]:px-2.5' : 'px-4'"
  >
    <AuthCard
      class="flex min-h-[22rem] flex-col justify-center max-[360px]:px-4 sm:min-h-96"
      :class="{
        'zf-sso-card--code': showSecondFactor,
        'zf-sso-card--bind': status === 'bind_required',
      }"
    >
      <div v-if="status !== 'bind_required'" class="text-center">
        <div
          v-if="status === 'loading'"
          class="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-zf-tile text-zp"
        >
          <el-icon class="is-loading text-xl"><LoadingIcon /></el-icon>
        </div>
        <ZIllustration
          v-else
          class="mx-auto mb-4"
          :name="statusIllustration"
          :compact="showSecondFactor"
        />

        <AuthHeading tag="h1" :title="statusTitle" :description="statusText" />
      </div>

      <div
        v-if="status === 'loading'"
        class="relative mt-6 h-1 overflow-hidden rounded-full bg-zf-hover"
      >
        <div class="zf-progress-indeterminate" />
      </div>

      <AuthSecondFactorInput
        v-else-if="showSecondFactor"
        v-model="code"
        class="mt-6"
        mode="page"
        :busy="submitting"
        :verified="status === 'success'"
        :error="codeError"
        @verify="verifySecondFactor"
        @back="status === 'success' ? goHome() : goLogin()"
      />

      <div v-else-if="status === 'bind_required'">
        <div class="mb-5 flex items-center gap-3">
          <div class="zf-icon-tile zf-icon-tile--md max-[360px]:hidden">
            <ImageSourceIcon v-if="provider?.icon" :icon="provider.icon" :size="28" />
            <LinkIcon v-else class="h-6 w-6 text-zp" />
          </div>
          <AuthHeading
            tag="h1"
            align="start"
            class="break-words"
            title="绑定已有 ZFile 账号"
            :description="bindingDescription"
          />
        </div>

        <div
          class="mb-5 break-words rounded-zf-md border border-border-light bg-zf-tile p-3 text-sm text-regular"
        >
          外部账号尚未绑定，请验证已有 ZFile 账号。
          <div
            v-if="
              externalAccount?.username &&
              externalAccount.displayName &&
              externalAccount.username !== externalAccount.displayName
            "
            class="mt-1 text-secondary"
          >
            用户名：{{ externalAccount.username }}
          </div>
          <div v-if="externalAccount?.maskedEmail" class="mt-1 text-secondary">
            邮箱：{{ externalAccount.maskedEmail }}
          </div>
        </div>

        <el-alert
          v-if="isLoginLocked && loginRetryAfterSeconds > 0"
          type="warning"
          :closable="false"
          show-icon
          class="mb-5"
        >
          <template #title> 登录尝试过于频繁，请在 {{ loginRetryAfterText }} 后重试。 </template>
        </el-alert>

        <el-form
          v-if="passwordEnabled"
          ref="bindingFormRef"
          :model="bindingForm"
          :rules="bindingRules"
          size="large"
          label-position="top"
          hide-required-asterisk
          class="zf-auth-verification-form"
          @submit.prevent="confirmBinding"
        >
          <el-form-item label="用户名" prop="username">
            <el-input
              ref="usernameInputRef"
              v-model.trim="bindingForm.username"
              :disabled="submitting || passkeyLoading"
              autocomplete="username"
              placeholder="ZFile 用户名"
              @change="refreshVerifyMode"
            />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="bindingForm.password"
              :disabled="submitting || passkeyLoading"
              type="password"
              show-password
              autocomplete="current-password"
              placeholder="ZFile 密码"
            />
          </el-form-item>
          <el-form-item
            v-if="requireTwoFactor"
            label="双因素动态码"
            prop="twoFactorCode"
            class="zf-auth-verification-form__code"
          >
            <AuthSecondFactorInput
              v-model="bindingForm.twoFactorCode"
              :busy="submitting || passkeyLoading"
              :error="codeError"
            />
          </el-form-item>
          <el-form-item v-if="requireImageCaptcha" prop="captchaCode">
            <div class="flex w-full gap-2">
              <el-input v-model.trim="bindingForm.captchaCode" placeholder="图形验证码" />
              <CaptchaImageButton
                :src="loginVerifyCodeImgData.imgBase64"
                @refresh="loadLoginVerifyCodeImgData"
              />
            </div>
          </el-form-item>
          <el-form-item v-if="requireTurnstile" prop="turnstileToken">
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
          </el-form-item>
          <el-button
            type="primary"
            native-type="submit"
            class="zf-btn-hero"
            :loading="submitting"
            :disabled="bindingDisabled"
          >
            验证并绑定
          </el-button>
        </el-form>

        <p v-if="!passkeyAvailable && !passwordEnabled" class="text-sm text-warning">
          没有可用的本地验证方式，请联系管理员。
        </p>
        <template v-if="passkeyAvailable">
          <div v-if="passwordEnabled" class="relative my-4">
            <div class="absolute inset-0 flex items-center">
              <div class="w-full border-t border-border-light" />
            </div>
            <div class="relative flex justify-center text-xs">
              <span class="bg-surface px-2 text-secondary">或</span>
            </div>
          </div>
          <el-button
            class="zf-btn-hero"
            :loading="passkeyLoading"
            :disabled="isLoginLocked || submitting"
            @click="confirmPasskeyBinding"
          >
            <i-heroicons-finger-print class="mr-2 h-5 w-5" />
            使用 Passkey 验证并绑定
          </el-button>
        </template>
      </div>

      <el-button
        v-else-if="status === 'error'"
        type="primary"
        class="zf-btn-hero mt-6"
        @click="goLogin"
      >
        返回登录页
      </el-button>
      <el-button v-else-if="status === 'success'" class="zf-btn-hero mt-6" @click="goHome">
        立即返回
      </el-button>
    </AuthCard>
  </main>
</template>

<script setup lang="ts">
import AuthSecondFactorInput from '~/components/auth/AuthSecondFactorInput.vue'
import useSecondFactorCode from '~/composables/auth/useSecondFactorCode'
import type {
  LoginResult,
  SsoProviderSummary,
  SsoExternalAccountSummary,
  SsoExchangeResult,
} from '~/types/auth'
import ZIllustration from '~/components/ZIllustration.vue'
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import type { InputInstance, FormInstance, FormRules } from 'element-plus'
import LoadingIcon from '~icons/heroicons/arrow-path-solid'
import LinkIcon from '~icons/heroicons/link'
import {
  confirmSsoPasskeyBindingReq,
  confirmSsoBindingReq,
  exchangeSsoLoginCodeReq,
  startSsoPasskeyBindingReq,
  verifySsoSecondFactorReq,
} from '~/api/home/login'
import useLoginVerify from '~/composables/auth/useLoginVerify'
import useTurnstile from '~/composables/auth/useTurnstile'
import AuthCard from '~/components/auth/AuthCard.vue'
import AuthHeading from '~/components/auth/AuthHeading.vue'
import AuthTurnstileField from '~/components/auth/AuthTurnstileField.vue'
import CaptchaImageButton from '~/components/auth/CaptchaImageButton.vue'
import { getErrorMessage, getErrorCode } from '~/utils/http-error'
import { setToken } from '~/utils/auth'
import { consumeGuestLoginRedirect } from '~/utils/login-redirect'
import {
  convertAssertionResponse,
  getPasskey,
  getWebAuthnEnvironmentStatus,
} from '~/utils/webauthn'

type PageStatus = 'loading' | 'success' | 'bind_required' | 'second_factor' | 'error'

const toast = useToast()
const router = useRouter()
const status = ref<PageStatus>('loading')
const errorMessage = ref('')
const successMessage = ref('登录成功，即将跳转到目标页面。')
const provider = ref<SsoProviderSummary>()
const externalAccount = ref<SsoExternalAccountSummary>()
const bindingToken = ref('')
const secondFactorToken = ref('')
const { code, codeError, codeComplete, codeRequested, resetCode, handleCodeError } =
  useSecondFactorCode()
const showSecondFactor = computed(
  () =>
    status.value === 'second_factor' || (status.value === 'success' && !!secondFactorToken.value)
)
const bindingDescription = computed(() =>
  [
    provider.value?.name || provider.value?.provider,
    externalAccount.value?.displayName || externalAccount.value?.username,
  ]
    .filter(Boolean)
    .join(' · ')
)
const submitting = ref(false)
const passwordEnabled = ref(true)
const passkeyEnabled = ref(false)
const passkeyLoading = ref(false)
const bindingFormRef = ref<FormInstance>()
const usernameInputRef = ref<InputInstance>()
const focusFirstInput = useInputAutofocus(() => usernameInputRef.value)
watch(status, (value) => {
  if (value === 'bind_required') void focusFirstInput()
})
const turnstileContainerRef = ref<HTMLElement>()

const bindingForm = reactive({
  username: '',
  password: '',
  twoFactorCode: code,
  captchaCode: '',
  captchaUUID: '',
  turnstileToken: '',
  sessionExpireMinutes: null as number | null,
})

const {
  requireImageCaptcha,
  requireTwoFactor: modeRequiresCode,
  requireTurnstile,
  turnstileSiteKey,
  isLoginLocked,
  loginRetryAfterSeconds,
  loginRetryAfterText,
  setLoginRetryAfterSeconds,
  verifyFieldRules,
  loginVerifyCodeImgData,
  loadLoginVerifyMode,
  loadLoginVerifyCodeImgData,
  cleanup: cleanupVerify,
} = useLoginVerify(computed(() => bindingForm.username))

const {
  turnstileToken,
  turnstileReady,
  turnstileError,
  turnstileLoading,
  turnstileWidgetSize,
  renderTurnstile,
  resetTurnstile,
  retryTurnstile,
  removeTurnstile,
  cleanup: cleanupTurnstile,
} = useTurnstile(turnstileContainerRef)

const passkeyAvailable = computed(
  () => passkeyEnabled.value && getWebAuthnEnvironmentStatus().available
)

const requireTwoFactor = computed(() => modeRequiresCode.value || codeRequested.value)
const bindingDisabled = computed(
  () =>
    isLoginLocked.value || passkeyLoading.value || (requireTwoFactor.value && !codeComplete.value)
)

const bindingRules: FormRules = {
  username: [{ required: true, message: '请输入 ZFile 用户名', trigger: ['blur', 'change'] }],
  password: [{ required: true, message: '请输入 ZFile 密码', trigger: ['blur', 'change'] }],
  ...verifyFieldRules,
}

const statusTitle = computed(() => {
  if (showSecondFactor.value) return '完成双因素认证'
  if (status.value === 'success') return '操作成功'
  if (status.value === 'error') return '单点登录失败'
  return '正在完成单点登录'
})

const statusText = computed(() => {
  if (showSecondFactor.value) return '请输入验证器中的 6 位动态码。'
  if (status.value === 'success') return successMessage.value
  if (status.value === 'error') return errorMessage.value || '登录凭证无效或已过期，请重新登录。'
  return '正在校验第三方身份与账号绑定，请稍候。'
})

const statusIllustration = computed(() => {
  if (showSecondFactor.value) return 'auth'
  if (status.value === 'success') return 'account-connected'
  return 'error'
})

watch(requireImageCaptcha, (enabled) => {
  if (!enabled) {
    bindingForm.captchaCode = ''
    bindingForm.captchaUUID = ''
  }
})

watch(() => bindingForm.username, resetCode)

watch(requireTwoFactor, (enabled) => {
  if (!enabled) resetCode()
})

watch(turnstileToken, (value) => {
  bindingForm.turnstileToken = value || ''
  if (value) bindingFormRef.value?.clearValidate?.(['turnstileToken'])
})

watch([requireTurnstile, turnstileSiteKey], ([required, siteKey]) => {
  if (!required || !siteKey) {
    bindingForm.turnstileToken = ''
    void removeTurnstile()
    return
  }
  if (status.value !== 'bind_required') return
  nextTick(() => void renderTurnstile(siteKey))
})

watch(
  () => loginVerifyCodeImgData.value.uuid,
  (uuid) => {
    if (uuid) bindingForm.captchaUUID = uuid
  }
)

const refreshVerifyMode = async () => {
  const captchaWasRequired = requireImageCaptcha.value
  try {
    await loadLoginVerifyMode(bindingForm.username, bindingForm.password)
    if (captchaWasRequired && requireImageCaptcha.value) {
      await loadLoginVerifyCodeImgData()
    }
    bindingForm.captchaUUID = loginVerifyCodeImgData.value.uuid || ''
  } catch (error) {
    if (!getErrorCode(error)) toast.error(getErrorMessage(error, '登录校验状态刷新失败，请重试。'))
  }
}

interface RequestErrorLike {
  name?: string
  message?: string
  data?: { data?: { retryAfterSeconds?: number }; retryAfterSeconds?: number }
  response?: {
    data?: { data?: { retryAfterSeconds?: number }; retryAfterSeconds?: number }
  }
}

const getRetryAfterSeconds = (error: unknown) => {
  const err = error as RequestErrorLike
  const data = err.response?.data || err.data
  const candidate = data?.data?.retryAfterSeconds ?? data?.retryAfterSeconds
  return typeof candidate === 'number' && candidate > 0 ? candidate : 0
}

const applyLoginResult = (loginResult?: LoginResult) => {
  if (!loginResult?.token) throw new Error('服务端未返回登录 token')
  setToken(loginResult.token, bindingForm.sessionExpireMinutes === 0)
  status.value = 'success'
  successMessage.value = '登录成功，即将跳转到目标页面。'
  toast.success('登录成功')
  const rememberedTarget = consumeGuestLoginRedirect()
  router.replace(
    rememberedTarget || (loginResult.admin ? loginResult.adminLoginRedirect || '/admin' : '/')
  )
}

const handleExchangeData = (data: SsoExchangeResult) => {
  if (data.action === 'LOGIN_SUCCESS') {
    applyLoginResult(data.loginResult)
    return
  }
  if (data.action === 'BIND_REQUIRED') {
    provider.value = data.provider
    externalAccount.value = data.externalAccount
    bindingToken.value = data.bindingToken || ''
    passwordEnabled.value = data.passwordEnabled !== false
    passkeyEnabled.value = data.passkeyEnabled === true
    status.value = 'bind_required'
    void loadLoginVerifyMode('', '').catch(() => {})
    return
  }
  if (data.action === 'SECOND_FACTOR_REQUIRED') {
    resetCode()
    secondFactorToken.value = data.secondFactorToken || ''
    status.value = 'second_factor'
    return
  }
  status.value = 'success'
  successMessage.value = '外部账号绑定成功。'
}

const confirmBinding = async () => {
  if (submitting.value || bindingDisabled.value) return
  bindingForm.captchaUUID = loginVerifyCodeImgData.value.uuid || bindingForm.captchaUUID
  const valid = await bindingFormRef.value?.validate().catch(() => false)
  if (!valid || submitting.value || bindingDisabled.value) return
  submitting.value = true
  try {
    const response = await confirmSsoBindingReq({
      bindingToken: bindingToken.value,
      loginRequest: { ...bindingForm },
    })
    handleExchangeData(response.data)
  } catch (error) {
    if (!handleCodeError(error)) toast.error(getErrorMessage(error, '账号验证或绑定失败'))
    bindingForm.captchaCode = ''
    const retryAfterSeconds = getRetryAfterSeconds(error)
    if (retryAfterSeconds > 0) setLoginRetryAfterSeconds(retryAfterSeconds)
    await refreshVerifyMode()
    if (requireTurnstile.value && turnstileReady.value) await resetTurnstile()
  } finally {
    submitting.value = false
  }
}

const confirmPasskeyBinding = async () => {
  if (submitting.value || passkeyLoading.value) return
  if (isLoginLocked.value) {
    toast.warning(`登录尝试过于频繁，请在 ${loginRetryAfterText.value} 后重试`)
    return
  }
  passkeyLoading.value = true
  try {
    const { data: options } = await startSsoPasskeyBindingReq(bindingToken.value)
    const credential = await getPasskey(options)
    const response = await confirmSsoPasskeyBindingReq({
      bindingToken: bindingToken.value,
      passkeyRequest: {
        challenge: options.challenge,
        credentialJson: convertAssertionResponse(credential),
        sessionExpireMinutes: bindingForm.sessionExpireMinutes,
      },
    })
    handleExchangeData(response.data)
  } catch (error) {
    const err = error as RequestErrorLike
    if (err.name !== 'AbortError' && err.message !== '操作被取消或超时') {
      toast.error(getErrorMessage(error, 'Passkey 验证或绑定失败'))
    }
  } finally {
    passkeyLoading.value = false
  }
}

const verifySecondFactor = async (code: string) => {
  if (submitting.value || status.value !== 'second_factor') return
  codeError.value = ''
  submitting.value = true
  try {
    const response = await verifySsoSecondFactorReq({
      secondFactorToken: secondFactorToken.value,
      code,
    })
    handleExchangeData(response.data)
  } catch (error) {
    if (['42015', '42023'].includes(getErrorCode(error))) {
      errorMessage.value = getErrorMessage(error, '双因素认证失败')
      status.value = 'error'
    } else if (!handleCodeError(error)) {
      resetCode()
      codeError.value = getErrorMessage(error, '双因素认证失败')
    }
  } finally {
    submitting.value = false
  }
}

const goLogin = () => router.replace('/login')
const goHome = () => router.replace('/')

onMounted(async () => {
  const code = new URLSearchParams(window.location.search).get('code')
  window.history.replaceState({}, document.title, window.location.pathname)
  if (!code) {
    status.value = 'error'
    errorMessage.value = '缺少 SSO 中转码，请重新登录。'
    return
  }
  try {
    const response = await exchangeSsoLoginCodeReq(code)
    handleExchangeData(response.data)
  } catch (error) {
    status.value = 'error'
    errorMessage.value = getErrorMessage(error, '单点登录失败')
  }
})

onBeforeUnmount(() => {
  cleanupVerify()
  cleanupTurnstile()
})
</script>

<style scoped>
.zf-sso-card--code,
.zf-sso-card--bind {
  max-width: 336px;
  padding-inline: clamp(0px, (100% - 282px) / 2, 27px);
}

@media (max-width: 767px) {
  .zf-sso-card--code {
    max-width: 384px;
  }
}

@media (min-width: 768px) {
  .zf-sso-card--code,
  .zf-sso-card--bind {
    padding-block: 28px;
  }

  .zf-sso-card--code {
    min-height: 344px;
  }

  .zf-sso-card--bind {
    max-width: 432px;
  }
}
</style>
