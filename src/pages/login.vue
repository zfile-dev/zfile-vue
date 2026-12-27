<template>
  <AuthSplitLayout class="zf-auth-login" :hero-title="'多源存储\n一站管理'" original-folder>
    <template #rightHeader>
      <AuthHeading :title="loginHeading" />
    </template>

    <el-form
      ref="loginFormRef"
      :rules="formRules"
      :model="formData"
      class="space-y-4"
      size="large"
      @submit.prevent="submitForm"
    >
      <fieldset :disabled="loading" class="min-w-0">
        <el-skeleton v-if="!methodsReady" :rows="3" animated aria-label="加载登录方式" />
        <AuthLoginMethods
          v-else
          :selected="selectedMethod"
          :password-enabled="passwordEnabled"
          :external-label="externalLabel"
          :email-enabled="emailLoginEnabled"
          :passkey-enabled="passkeyEnabled"
          :passkey-loading="passkeyLoading"
          :locked="isLoginLocked"
          @choose="chooseMethod"
          @passkey="handlePasskeyLogin"
        >
          <template #credentials>
            <el-form-item v-if="emailMode" prop="email">
              <div class="w-full">
                <label class="zf-field-label" for="login-email">邮箱</label>
                <el-input
                  id="login-email"
                  v-model.trim="formData.email"
                  type="email"
                  autocomplete="email"
                  placeholder="请输入已验证的邮箱"
                  @change="handleUsernameChange"
                />
              </div>
            </el-form-item>
            <el-form-item v-else prop="username">
              <div class="group relative w-full">
                <label class="zf-field-label" for="login-username">账号</label>
                <el-input
                  id="login-username"
                  ref="usernameInputRef"
                  v-model.trim="formData.username"
                  :placeholder="usernamePlaceholder"
                  class=""
                  autocomplete="username webauthn"
                  @input="handleUsernameChange"
                  @change="handleUsernameChange"
                />
              </div>
            </el-form-item>

            <el-form-item v-if="emailMode" prop="emailCode">
              <div class="w-full">
                <label class="zf-field-label" for="login-email-code">邮箱验证码</label>
                <div class="flex gap-2">
                  <el-input
                    id="login-email-code"
                    ref="emailCodeInputRef"
                    v-model.trim="formData.emailCode"
                    autocomplete="one-time-code"
                    inputmode="numeric"
                    maxlength="6"
                    placeholder="6 位邮箱验证码"
                  />
                  <el-button
                    native-type="button"
                    :loading="sendingEmailCode"
                    :disabled="countdown > 0 || isLoginLocked || loading"
                    @click="sendEmailCode"
                  >
                    {{ countdown > 0 ? `${countdown}s 后重发` : '发送验证码' }}
                  </el-button>
                </div>
                <p
                  v-if="sentTo === formData.email && sentTo"
                  role="status"
                  class="mt-1 text-xs text-secondary"
                >
                  若该邮箱已绑定账号，请查收登录验证码。
                </p>
              </div>
            </el-form-item>
            <el-form-item v-else prop="password">
              <div class="w-full">
                <label class="zf-field-label" for="login-password">密码</label>
                <el-input
                  id="login-password"
                  v-model.trim="formData.password"
                  placeholder="请输入密码"
                  type="password"
                  show-password
                  class=""
                />
              </div>
            </el-form-item>
          </template>
          <template #checks>
            <el-form-item v-if="requireImageCaptcha" prop="captchaCode">
              <div class="w-full">
                <label class="zf-field-label" for="login-captcha">图形验证码</label>
                <div class="flex gap-2">
                  <el-input
                    id="login-captcha"
                    ref="captchaCodeInputRef"
                    v-model.trim="formData.captchaCode"
                    class="flex-1"
                    placeholder="输入右侧字符"
                  />
                  <CaptchaImageButton
                    :src="loginVerifyCodeImgData?.imgBase64"
                    @refresh="loadLoginVerifyCodeImgData()"
                  />
                </div>
              </div>
            </el-form-item>

            <el-form-item v-if="requireTurnstile" prop="turnstileToken">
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
          </template>
          <template #preferences>
            <el-form-item v-if="sessionExpireOptions.length > 0">
              <div class="w-full">
                <div class="zf-field-label flex items-center gap-1">
                  <label for="login-expiry">登录有效期</label>
                  <el-tooltip
                    v-if="selectOnlyThisOption"
                    effect="dark"
                    placement="top"
                    :show-after="200"
                    content="登录状态只保存在当前标签页（刷新不受影响）；新开标签页/窗口不会继承。"
                  >
                    <i-heroicons-information-circle class="h-4 w-4 cursor-pointer text-secondary" />
                  </el-tooltip>
                </div>
                <el-select id="login-expiry" v-model="formData.sessionExpireMinutes" class="w-full">
                  <el-option
                    v-for="item in sessionExpireOptions"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </div>
            </el-form-item>

            <div v-if="!isExternalLogin && !emailMode" class="flex items-center justify-between">
              <el-checkbox
                v-model="formData.rememberPassword"
                label="记住密码"
                class="zf-checkbox--subtle"
              />
              <button
                v-if="passwordResetEnabled"
                type="button"
                class="link text-sm font-medium hover:underline"
                @click="forgotPasswordDialogRef?.openDialog()"
              >
                忘记密码？
              </button>
            </div>
          </template>
          <template #submit>
            <el-button
              :loading="loading"
              :disabled="isLoginLocked"
              native-type="submit"
              class="zf-btn-hero"
              type="primary"
            >
              登录
            </el-button>
          </template>
          <template #status>
            <el-alert
              v-if="isLoginLocked && loginRetryAfterSeconds > 0"
              type="warning"
              :closable="false"
              show-icon
            >
              <template #title>
                登录尝试过于频繁，请在 {{ loginRetryAfterText }} 后重试。
              </template>
            </el-alert>

            <p v-if="verificationNotice" role="status" class="text-sm text-secondary">
              {{ verificationNotice }}
            </p></template
          >
          <template #register>
            <div
              v-if="passwordEnabled && !isExternalLogin && registrationEnabled"
              class="text-center text-sm text-secondary"
            >
              还没有账号？
              <router-link :to="registerPath" class="font-medium text-zp hover:underline">
                立即注册
              </router-link>
            </div>
          </template>
          <template #alternatives>
            <p
              v-if="passkeyAutoLoginTrying || passkeyLoading"
              role="status"
              class="text-center text-sm text-secondary"
            >
              正在等待 Passkey 验证
            </p>
            <p
              v-if="!loadingSso && !ssoList.length && !hasOtherMethods"
              role="status"
              class="text-center text-sm text-secondary"
            >
              暂无可用的登录方式，请联系管理员。
            </p>
            <div v-if="ssoList.length" class="pt-1">
              <div v-if="hasOtherMethods" class="relative py-2.5">
                <div class="absolute inset-0 flex items-center">
                  <div class="w-full border-t border-border-light"></div>
                </div>
                <div class="relative flex justify-center text-xs">
                  <span class="bg-surface px-2 text-secondary">其他方式登录</span>
                </div>
              </div>
              <div class="flex flex-wrap justify-center gap-3">
                <el-tooltip
                  v-for="item in ssoList"
                  :key="item.provider"
                  :content="item.name || item.provider"
                  :disabled="!hasOtherMethods"
                  effect="dark"
                  placement="top"
                  :show-after="300"
                >
                  <a
                    :href="
                      concatPath(globalConfigStore.serverAddress, 'sso', item.provider, 'login')
                    "
                    :class="
                      hasOtherMethods
                        ? 'h-11 w-11 rounded-zf-lg'
                        : 'w-40 max-w-full flex-col gap-3 rounded-zf-xl px-2 py-5 text-center text-sm font-medium text-primary max-sm:w-36'
                    "
                    class="zf-auth-sso__provider group inline-flex items-center justify-center border border-zp/20 bg-surface outline-none transition-colors hover:border-zp/60 hover:bg-zp/5 hover:text-zp focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zp"
                    :aria-label="`使用 ${item.name || item.provider} 登录`"
                    data-testid="login-sso-provider"
                    :data-sso-provider="item.provider"
                    @click="rememberRedirectBeforeSso"
                  >
                    <ImageSourceIcon
                      :icon="item.icon"
                      :click-preview="false"
                      :size="hasOtherMethods ? 24 : 36"
                      class="transition-transform duration-300 group-hover:scale-105"
                      :class="{ 'dark:invert': item.provider.toLowerCase() === 'github' }"
                    />
                    <span v-if="!hasOtherMethods" class="text-balance break-all"
                      >使用{{ item.name || item.provider }}登录</span
                    >
                  </a>
                </el-tooltip>
              </div>
            </div>
          </template>
        </AuthLoginMethods>
      </fieldset>
    </el-form>

    <template #footer>
      <AuthFooter />
    </template>
  </AuthSplitLayout>
  <AuthSecondFactorDialog
    v-model="otpOpen"
    :busy="loading"
    :feedback="otpFeedback"
    :error="otpError"
    @verify="confirmOtp"
  />
  <ForgotPasswordDialog ref="forgotPasswordDialogRef" :entry="loginEntry" />
</template>

<script setup lang="ts">
import { focusInvalidInput, useInputAutofocus } from '~/composables/useInputAutofocus'
import {
  checkLoginReq,
  emailLoginReq,
  getEmailLoginConfigReq,
  getPasswordResetConfigReq,
  loginReq,
  sendLoginEmailCodeReq,
} from '~/api/home/user'
import { useCodeCountdown } from '~/composables/auth/useCodeCountdown'
import { getErrorCode, getErrorMessage } from '~/utils/http-error'
import { loadSsoLoginListReq } from '~/api/home/login'
import { installStatusReq } from '~/api/home/install'
import { loadGlobalSiteConfigReq } from '~/api/home/home'
import { loadPublicRegistrationConfigReq } from '~/api/home/registration'
import { setToken } from '~/utils/auth'
import {
  clearGuestLoginRedirect,
  consumeGuestLoginRedirect,
  isAdminLoginRedirectTarget,
  isGuestLoginRedirectTarget,
  isResolvableAdminRedirect,
  normalizeLoginRedirectTarget,
  rememberGuestLoginRedirect,
} from '~/utils/login-redirect'

import useGlobalConfigStore from '~/stores/global-config'
import useStorageConfigStore from '~/stores/storage-config'
import useCustomCode from '~/composables/useCustomCode'
import { concatPath } from '~/utils'
import MessageBox from '~/components/messageBox/messageBox'

import useLoginEntry from '~/composables/auth/useLoginEntry'
import useLoginVerify from '~/composables/auth/useLoginVerify'
import { devLog } from '~/utils/debug-log'
import usePasskeyLogin from '~/composables/auth/usePasskeyLogin'
import useSessionConfig from '~/composables/auth/useSessionConfig'
import useTurnstile from '~/composables/auth/useTurnstile'
import AuthSplitLayout from '~/components/auth/AuthSplitLayout.vue'
import AuthFooter from '~/components/auth/AuthFooter.vue'
import AuthLoginMethods from '~/components/auth/AuthLoginMethods.vue'
import AuthSecondFactorDialog from '~/components/auth/AuthSecondFactorDialog.vue'
import AuthHeading from '~/components/auth/AuthHeading.vue'
import AuthTurnstileField from '~/components/auth/AuthTurnstileField.vue'
import CaptchaImageButton from '~/components/auth/CaptchaImageButton.vue'
import ForgotPasswordDialog from '~/components/user/ForgotPasswordDialog.vue'
import type { LoginFormMethod } from '~/types/auth'
import useLoginMethod from '~/composables/auth/useLoginMethod'

const toast = useToast()

const route = useRoute()
const router = useRouter()
const globalConfigStore = useGlobalConfigStore()
const storageConfigStore = useStorageConfigStore()
interface LoginCustomCodeConfig {
  loginCustomCss?: string
  loginCustomJs?: string
}

interface SsoLoginItem {
  provider: string
  name?: string
  icon: string
}

interface LoginRedirectResult {
  target: string
  reason: string
  stale?: boolean
  configured?: string
}

interface RetryAfterPayload {
  retryAfterSeconds?: unknown
  data?: { retryAfterSeconds?: unknown } | null
}

interface RetryAfterErrorLike {
  response?: { data?: RetryAfterPayload | null } | null
  data?: RetryAfterPayload | null
}

type FormValidatorCallback = (error?: Error) => void

const customCodeConfig = shallowRef<LoginCustomCodeConfig | null>(null)
useCustomCode(
  'login',
  () => customCodeConfig.value?.loginCustomCss,
  () => customCodeConfig.value?.loginCustomJs
)
const passwordEnabled = computed(
  () => storageConfigStore.globalConfig.passwordLoginEnable !== false
)
const siteReady = loadGlobalSiteConfigReq(false)
  .then((res) => {
    if (res.data) {
      storageConfigStore.updateGlobalConfig(res.data)
      customCodeConfig.value = {
        loginCustomCss: res.data.loginCustomCss,
        loginCustomJs: res.data.loginCustomJs,
      }
    }
  })
  .catch((error) => {
    console.error('[login] 加载站点配置失败', error.message)
  })

const { loginEntry, validateCurrentLoginEntry } = useLoginEntry(route, router)
const registrationEnabled = ref(false)
const resendSeconds = ref(60)
const passwordResetEnabled = ref(false)
const forgotPasswordDialogRef = ref()
const emailLoginEnabled = ref(false)
const methodsReady = ref(false)
const selectedMethod = ref<LoginFormMethod | null>(null)
const emailMode = computed(() => selectedMethod.value === 'email')
const isExternalLogin = computed(() => selectedMethod.value === 'external')
const emailCodeInputRef = ref()
const sendingEmailCode = ref(false)
const sentTo = ref('')
const otpOpen = ref(false)
const otpError = ref('')
const verificationNotice = ref('')
const serverRequiresOtp = ref(false)
const { countdown, startCountdown } = useCodeCountdown()
const registerPath = computed(() =>
  loginEntry.value ? `/register/${encodeURIComponent(loginEntry.value)}` : '/register'
)

loadPublicRegistrationConfigReq(
  typeof route.params.entry === 'string' ? route.params.entry.trim() : ''
)
  .then((res) => {
    registrationEnabled.value = res.data.registrationEnabled === true
    resendSeconds.value = res.data.registrationEmailCodeResendSeconds ?? 60
  })
  .catch(() => {
    registrationEnabled.value = false
  })

const rememberStorage = useStorage<{
  remember: boolean | null
  username: string
  password: string
}>('zfile-login-storage', {
  remember: null,
  username: '',
  password: '',
})

const rememberedLoginSnapshot = {
  remember: rememberStorage.value.remember === true,
  username: rememberStorage.value.username,
  password: rememberStorage.value.password,
}

const loading = ref(false)
const otpVerified = ref(false)
const otpFeedback = computed(() => {
  if (otpVerified.value) return 'verified'
  return otpOpen.value && loading.value ? 'verifying' : undefined
})
const loginFormRef = ref()

const usernameInputRef = ref()
const focusFirstInput = useInputAutofocus(() => usernameInputRef.value)
const captchaCodeInputRef = ref()
const turnstileContainerRef = ref()

const formData = ref({
  username:
    typeof route.query.username === 'string' && route.query.username
      ? route.query.username
      : rememberStorage.value.username,
  email: '',
  emailCode: '',
  password: rememberStorage.value.password,
  captchaCode: '',
  captchaUUID: '',
  twoFactorCode: '',
  turnstileToken: '',
  sessionExpireMinutes: null as number | null,
  rememberPassword: rememberStorage.value.remember === true,
})
const loginMethod = useLoginMethod({
  loginEntry,
  handleLoginSuccess: (payload) => handleLoginSuccess(payload),
  handleLoginFailure: (error, requiresOtp) =>
    handleLoginFailure(error as RetryAfterErrorLike, requiresOtp),
})
const externalLabel = computed(() => loginMethod?.label.value)
const usernamePlaceholder = computed(() =>
  isExternalLogin.value ? '请输入用户名' : '请输入用户名或邮箱'
)
const loginHeading = computed(() => {
  if (isExternalLogin.value) return externalLabel.value || '登录'
  if (emailMode.value) return '邮箱验证码登录'
  return selectedMethod.value === 'password' ? '密码登录' : '欢迎回来'
})

const loginIdentifier = computed(() =>
  emailMode.value ? formData.value.email : formData.value.username
)

const focusVerifyInput = () => {
  if (requireImageCaptcha.value) {
    captchaCodeInputRef.value?.focus?.()
    return
  }
}

const {
  requireImageCaptcha,
  requireTwoFactor,
  requireTurnstile,
  turnstileSiteKey,
  isLoginLocked,
  loginRetryAfterSeconds,
  loginRetryAfterText,
  setLoginRetryAfterSeconds,
  loginVerifyCodeImgData,
  loadLoginVerifyMode,
  loadLoginVerifyCodeImgData,
  cleanup: cleanupVerify,
} = useLoginVerify(loginIdentifier, rememberedLoginSnapshot, focusVerifyInput, () =>
  checkPasskeyAvailability()
)

const activeRequireTwoFactor = computed(
  () => serverRequiresOtp.value || (!isExternalLogin.value && requireTwoFactor.value)
)

const {
  turnstileToken,
  turnstileReady,
  turnstileLoading,
  turnstileError,
  turnstileWidgetSize,
  renderTurnstile,
  resetTurnstile,
  retryTurnstile,
  removeTurnstile,
  cleanup: cleanupTurnstile,
} = useTurnstile(turnstileContainerRef)

const formRules = ref({
  email: [
    { required: true, type: 'email' as const, message: '请输入有效的邮箱地址', trigger: 'blur' },
  ],
  emailCode: [
    { required: true, pattern: /^\d{6}$/, message: '请输入六位邮箱验证码', trigger: 'blur' },
  ],
  username: [{ required: true, message: '请输入账号', trigger: ['change', 'blur'] }],
  password: [{ required: true, message: '请输入密码', trigger: ['change', 'blur'] }],
  captchaCode: [
    {
      trigger: ['change', 'blur'],
      validator: (_rule: unknown, value: string, callback: FormValidatorCallback) => {
        if (requireImageCaptcha.value && !value) {
          callback(new Error('请输入图形验证码'))
          return
        }
        callback()
      },
    },
  ],
  turnstileToken: [
    {
      trigger: ['change', 'blur'],
      validator: (_rule: unknown, value: string, callback: FormValidatorCallback) => {
        if (requireTurnstile.value && !value) {
          callback(new Error('请完成人机验证'))
          return
        }
        callback()
      },
    },
  ],
})

watch(requireImageCaptcha, (enabled) => {
  if (!enabled) {
    formData.value.captchaCode = ''
    formData.value.captchaUUID = ''
  }
})

watch(requireTurnstile, (enabled) => {
  if (!enabled) {
    formData.value.turnstileToken = ''
  }
})

watch(turnstileToken, (token) => {
  formData.value.turnstileToken = token || ''
  if (token) {
    loginFormRef.value?.clearValidate?.(['turnstileToken'])
  }
})

watch(
  () => formData.value.email,
  () => {
    formData.value.emailCode = ''
    formData.value.twoFactorCode = ''
    sentTo.value = ''
  }
)

watch(isExternalLogin, () => {
  if (requireTurnstile.value && turnstileReady.value) {
    resetTurnstile().catch(() => {})
  }
})

watch(
  [requireTurnstile, turnstileSiteKey, turnstileContainerRef],
  ([enabled, siteKey, container]) => {
    if (!enabled || !siteKey || !container) {
      void removeTurnstile()
      formData.value.turnstileToken = ''
      return
    }

    nextTick(() => {
      void renderTurnstile(siteKey)
    })
  }
)

const { sessionExpireOptions, loadSessionConfig, isOnlyThisSession } = useSessionConfig()

const selectOnlyThisOption = computed(() => {
  return isOnlyThisSession(formData.value.sessionExpireMinutes)
})

const handleUsernameChange = () => {
  loadLoginVerifyMode(loginIdentifier.value, emailMode.value ? '' : formData.value.password)
}

watch([loginIdentifier, emailMode, isExternalLogin], () => {
  serverRequiresOtp.value = false
  otpOpen.value = false
  otpError.value = ''
  verificationNotice.value = ''
  formData.value.twoFactorCode = ''
})
let localPasswordDraft = ''
const chooseMethod = (method: LoginFormMethod | null) => {
  cancelAutoPasskeyLogin()
  if (method === 'external') {
    localPasswordDraft = formData.value.password
    formData.value.password = ''
  } else if (isExternalLogin.value) {
    formData.value.password = localPasswordDraft
    localPasswordDraft = ''
  }
  selectedMethod.value = method
  formData.value.captchaCode = ''
  loginFormRef.value?.clearValidate()
  if (method) handleUsernameChange()
}

const sendEmailCode = async () => {
  if (sendingEmailCode.value || countdown.value || isLoginLocked.value) return
  if (!(await loginFormRef.value.validateField('email').catch(() => false))) return
  if (sendingEmailCode.value) return
  const email = formData.value.email
  sendingEmailCode.value = true
  sentTo.value = ''
  try {
    await sendLoginEmailCodeReq(email, loginEntry.value)
    if (emailMode.value && email === formData.value.email) {
      startCountdown(resendSeconds.value)
      sentTo.value = email
      emailCodeInputRef.value?.focus()
    }
  } catch (error) {
    if (emailMode.value && email === formData.value.email) {
      toast.error(getErrorMessage(error, '发送验证码失败，请稍后重试'))
    }
  } finally {
    sendingEmailCode.value = false
  }
}

const loginSuccessRedirect = computed(() => {
  return normalizeLoginRedirectTarget(route.query.redirect)
})

const rememberRedirectBeforeSso = () => {
  if (isGuestLoginRedirectTarget(loginSuccessRedirect.value)) {
    rememberGuestLoginRedirect(loginSuccessRedirect.value)
  }
}

const resolvePreferredLoginRedirect = (isAdmin?: boolean | null): LoginRedirectResult => {
  const queryRedirect = loginSuccessRedirect.value
  if (queryRedirect && (isAdmin || !isAdminLoginRedirectTarget(queryRedirect))) {
    clearGuestLoginRedirect()
    return {
      target: queryRedirect,
      reason: isGuestLoginRedirectTarget(queryRedirect) ? 'guest-query' : 'query',
    }
  }

  const rememberedTarget = consumeGuestLoginRedirect()
  if (rememberedTarget) {
    return {
      target: rememberedTarget,
      reason: 'guest-session',
    }
  }

  return {
    target: '',
    reason: '',
  }
}

const resolveLoginSuccessTarget = (
  isAdmin?: boolean,
  adminLoginRedirect?: string
): LoginRedirectResult => {
  const preferredRedirect = resolvePreferredLoginRedirect(isAdmin)
  if (preferredRedirect.target) {
    return preferredRedirect
  }

  if (isAdmin) {
    const configured = adminLoginRedirect || ''
    if (configured && !isResolvableAdminRedirect(router, configured)) {
      return {
        target: '/admin',
        reason: 'admin-redirect-stale',
        stale: true,
        configured,
      }
    }
    return {
      target: configured || '/admin',
      reason: 'admin-default',
    }
  }

  return {
    target: '/',
    reason: 'user-default',
  }
}

const handleLoginSuccess = ({
  token,
  isAdmin,
  adminLoginRedirect,
  passwordExpired = false,
}: {
  token?: string
  isAdmin?: boolean
  adminLoginRedirect?: string
  passwordExpired?: boolean
}) => {
  otpVerified.value = otpOpen.value && Boolean(formData.value.twoFactorCode)
  otpOpen.value = false
  setToken(token as string, selectOnlyThisOption.value)

  if (passwordExpired) {
    const { target } = resolvePreferredLoginRedirect(isAdmin)
    router.replace(
      target
        ? { path: '/force-change-password', query: { redirect: target } }
        : '/force-change-password'
    )
    return
  }

  toast.success('登录成功', { duration: 1000 })
  const { target, reason, stale, configured } = resolveLoginSuccessTarget(
    isAdmin,
    adminLoginRedirect
  )
  devLog('auth', 'login success redirect', {
    role: isAdmin ? 'admin' : 'user',
    reason,
    to: target,
    from: route.fullPath,
  })
  router.replace(target)
  if (stale) {
    MessageBox.confirm(
      `配置的「登录后跳转地址」${configured} 已失效（后台目录可能已变更），已为您返回后台首页。是否前往个人账户重新设置？`,
      '登录跳转地址已失效',
      {
        type: 'warning',
        confirmButtonText: '去个人账户设置',
        cancelButtonText: '知道了',
        callback: (action) => {
          if (action === 'confirm') {
            router.push('/admin/my-account')
          }
        },
      }
    )
  }
}

const {
  passkeyEnabled,
  passkeyLoading,
  passkeyAutoLoginTrying,
  loadPasskeyLoginConfig,
  handlePasskeyLogin,
  checkPasskeyAvailability,
  cancelAutoPasskeyLogin,
} = usePasskeyLogin(
  loginEntry,
  computed(() => formData.value.sessionExpireMinutes),
  handleLoginSuccess
)

const getRetryAfterSecondsFromError = (error: RetryAfterErrorLike | null | undefined) => {
  const responseData = error?.response?.data || error?.data
  const candidate = responseData?.data?.retryAfterSeconds ?? responseData?.retryAfterSeconds
  if (typeof candidate === 'number' && candidate > 0) {
    return candidate
  }
  return 0
}

const handleLoginFailure = async (error: RetryAfterErrorLike, requiresOtp = false) => {
  const code = getErrorCode(error)
  const needsOtp = requiresOtp || code === '43010'
  const submittedOtp = Boolean(formData.value.twoFactorCode)
  formData.value.twoFactorCode = ''
  if (needsOtp) serverRequiresOtp.value = true
  const retryAfterSeconds = getRetryAfterSecondsFromError(error)
  if (retryAfterSeconds > 0) setLoginRetryAfterSeconds(retryAfterSeconds)
  try {
    await loadLoginVerifyMode(loginIdentifier.value, emailMode.value ? '' : formData.value.password)
    if (requireImageCaptcha.value) {
      formData.value.captchaCode = ''
      await loadLoginVerifyCodeImgData()
    }
    if (requireTurnstile.value && turnstileReady.value) await resetTurnstile()
  } catch (refreshError) {
    otpOpen.value = false
    verificationNotice.value = getErrorMessage(refreshError, '登录校验状态刷新失败，请重试。')
    return
  } finally {
    loading.value = false
  }
  const repeatHuman = requireImageCaptcha.value || requireTurnstile.value
  otpOpen.value = needsOtp && !repeatHuman && !isLoginLocked.value
  otpError.value = needsOtp && submittedOtp ? '动态码有误，请重新输入。' : ''
  verificationNotice.value =
    needsOtp && repeatHuman
      ? submittedOtp
        ? '动态码有误，请重新完成人机校验后再试。'
        : '该账号已启用双因素认证，请重新完成人机校验后继续。'
      : ''
}

const confirmOtp = (code: string) => {
  if (loading.value || !otpOpen.value) return
  formData.value.twoFactorCode = code
  submitForm()
}
watch(otpOpen, (open) => {
  if (open) {
    otpVerified.value = false
  } else {
    formData.value.twoFactorCode = ''
    otpError.value = ''
  }
})

const submitForm = () => {
  const method = selectedMethod.value
  if (loading.value || !method) return
  if (isLoginLocked.value) {
    toast.warning(`登录尝试过于频繁，请在 ${loginRetryAfterText.value} 后重试`)
    return
  }

  loginFormRef.value.validate((checked: boolean) => {
    if (checked) {
      if (loading.value || selectedMethod.value !== method) return
      if (activeRequireTwoFactor.value && !formData.value.twoFactorCode) {
        otpError.value = ''
        otpOpen.value = true
        return
      }
      loading.value = true
      verificationNotice.value = ''
      if (emailMode.value && !isExternalLogin.value) {
        const {
          email,
          emailCode,
          twoFactorCode,
          captchaCode,
          captchaUUID,
          turnstileToken,
          sessionExpireMinutes,
        } = formData.value
        emailLoginReq(
          {
            username: email,
            code: emailCode,
            twoFactorCode,
            captchaCode,
            captchaUUID,
            turnstileToken,
            sessionExpireMinutes,
          },
          loginEntry.value
        )
          .then(({ data }) => handleLoginSuccess({ ...data, isAdmin: data.admin }))
          .catch(handleLoginFailure)
        return
      }
      const loginData = {
        username: formData.value.username,
        password: formData.value.password,
        captchaCode: formData.value.captchaCode,
        captchaUUID: formData.value.captchaUUID,
        twoFactorCode: formData.value.twoFactorCode,
        turnstileToken: formData.value.turnstileToken,
        sessionExpireMinutes: formData.value.sessionExpireMinutes,
      }
      if (isExternalLogin.value) {
        loginMethod?.submit(loginData)
        return
      }
      loginReq(loginData, loginEntry.value)
        .then((response) => {
          const token = response.data.token
          const isAdmin = response.data.admin
          const adminLoginRedirect = response.data.adminLoginRedirect

          if (formData.value.rememberPassword) {
            rememberStorage.value.username = formData.value.username
            rememberStorage.value.password = formData.value.password
            rememberStorage.value.remember = true
          } else {
            rememberStorage.value.username = ''
            rememberStorage.value.password = ''
            rememberStorage.value.remember = false
          }

          handleLoginSuccess({
            token,
            isAdmin,
            adminLoginRedirect,
            passwordExpired: response.data.passwordExpired,
          })
        })
        .catch(handleLoginFailure)
    } else {
      otpOpen.value = false
      void focusInvalidInput(loginFormRef.value)
    }
  })
}

watch(
  () => loginVerifyCodeImgData.value?.uuid,
  (uuid) => {
    if (uuid) {
      formData.value.captchaUUID = uuid
    }
  }
)

const hasOtherMethods = computed(
  () =>
    passwordEnabled.value ||
    emailLoginEnabled.value ||
    !!externalLabel.value ||
    passkeyEnabled.value
)
const ssoList = ref<SsoLoginItem[]>([])
const loadingSso = ref(true)

onMounted(async () => {
  const valid = await validateCurrentLoginEntry()
  if (!valid) {
    return
  }

  getPasswordResetConfigReq(loginEntry.value)
    .then((res) => {
      passwordResetEnabled.value = res.data.enabled === true
    })
    .catch(() => {
      passwordResetEnabled.value = false
    })

  const emailConfig = getEmailLoginConfigReq(loginEntry.value)
    .then((res) => {
      emailLoginEnabled.value = res.data === true
    })
    .catch(() => {
      emailLoginEnabled.value = false
    })

  void Promise.all([
    siteReady,
    emailConfig,
    loginMethod?.loadConfig(),
    loadPasskeyLoginConfig(),
  ]).then(() => {
    if (!emailLoginEnabled.value && !externalLabel.value && !passkeyEnabled.value) {
      selectedMethod.value = passwordEnabled.value ? 'password' : null
    }
    methodsReady.value = true
    void focusFirstInput()
  })

  installStatusReq().then((response) => {
    if (!response.data) {
      router.push('/install')
    }
  })

  checkLoginReq().then((response) => {
    const isLogin = response.data.isLogin
    const isAdmin = response.data.isAdmin
    if (!isLogin) {
      return
    }

    const preferredRedirect = resolvePreferredLoginRedirect(isAdmin)
    if (preferredRedirect.target) {
      devLog('auth', 'login page auto redirect', {
        role: isAdmin ? 'admin' : 'user',
        reason: preferredRedirect.reason,
        to: preferredRedirect.target,
      })
      router.replace(preferredRedirect.target)
      return
    }

    if (isAdmin) {
      devLog('auth', 'login page auto redirect', {
        role: 'admin',
        reason: 'admin-default',
        to: '/admin',
      })
      router.replace('/admin')
    }
  })

  loadSsoLoginListReq()
    .then((response) => {
      ssoList.value = response.data
    })
    .finally(() => {
      loadingSso.value = false
    })

  loadSessionConfig().then((expireDefault) => {
    if (expireDefault !== null) {
      formData.value.sessionExpireMinutes = expireDefault
    }
  })

  loadLoginVerifyMode(formData.value.username, formData.value.password)
})

onBeforeUnmount(() => {
  cancelAutoPasskeyLogin()
  cleanupVerify()
  cleanupTurnstile()
})
</script>

<style scoped>
.zf-auth-login {
  --zf-palette-main: #a9dcff;
}

.zf-auth-login :deep(.zf-auth-visual__anchor) {
  margin-top: -100px;
  opacity: 0.96;
}

.zf-auth-login :deep(.zf-auth-visual .zf-auth-visual__shell) {
  transform: rotate(-2.4deg);
  transform-origin: top right;
}

html:not(.dark) .zf-auth-login :deep(.zf-auth-visual__shell) {
  --zf-av-accent: var(--zf-palette-main);
  --zf-av-surface-3: color-mix(in srgb, var(--zf-palette-main) 24%, transparent);
  --zf-av-border-hi: color-mix(in srgb, var(--zf-palette-main) 55%, transparent);
}

.zf-auth-login :deep(.zf-auth-visual__row-ico) {
  --zf-av-tile-fill: transparent;
}

html:not(.dark) .zf-auth-login :deep(.zf-auth-visual__row-ico) {
  --zf-av-tile-active-fill: transparent;
}

.zf-auth-login :deep(.zf-auth-visual__row-svg) {
  width: 14px;
  height: 14px;
  stroke-width: 1.6;
}

html:not(.dark) .zf-auth-login :deep(.zf-auth-visual__logo) {
  background: var(--zf-palette-main);
}
</style>
