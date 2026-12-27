<template>
  <div class="w-full">
    <slot
      v-if="$slots.summary"
      name="summary"
      :bindings="bindings"
      :providers="availableProviders"
      :has-providers="!!providers.length"
      :can-verify="passwordAllowed || passkeyAvailable"
      :label="accountLabel"
      :bind="openBind"
      :unbind="openUnbind"
      :busy="stepUpBusy || loading"
      :loading="dataLoading"
      :error="loadError"
      :retry="loadData"
    />
    <el-button v-else-if="loadError" @click="loadData">加载失败，重试</el-button>
    <div v-else-if="loading || dataLoading" class="py-6 text-center text-sm text-secondary">
      正在加载外部账号绑定…
    </div>

    <AccountVerificationStep
      v-if="verification"
      :dialog="!!$slots.summary"
      :verification="verification"
      :busy="stepUpBusy"
      @cancel="resetStepUp"
      @opened="focusPasswordInput"
    >
      <section class="zf-account-verification" :aria-label="verification.title">
        <p
          class="mb-6 rounded-zf-md border p-3 text-sm leading-[22px]"
          :class="
            unbinding
              ? 'border-danger/15 bg-danger-soft text-danger'
              : 'border-border-light bg-zf-tile text-regular'
          "
        >
          {{
            unbinding
              ? '解绑后将退出当前账号，且无法再通过该外部账号登录。'
              : '验证当前 ZFile 账号后，将前往服务商授权。'
          }}
        </p>
        <p v-if="isLoginLocked" class="mb-4 text-sm text-warning" role="alert">
          登录尝试过于频繁，请在 {{ loginRetryAfterText }} 后重试。
        </p>
        <el-form
          ref="stepUpFormRef"
          :model="stepUpForm"
          :rules="stepUpRules"
          label-position="top"
          size="large"
          hide-required-asterisk
          class="zf-auth-verification-form"
          @submit.prevent="submitStepUp"
        >
          <el-form-item label="用户名">
            <el-input v-model="stepUpForm.username" readonly />
          </el-form-item>
          <el-form-item label="密码" prop="password">
            <el-input
              ref="passwordInputRef"
              v-model="stepUpForm.password"
              type="password"
              :disabled="stepUpBusy"
              show-password
              autocomplete="current-password"
            />
          </el-form-item>
          <el-form-item
            v-if="requireTwoFactor"
            label="双因素动态码"
            prop="twoFactorCode"
            class="zf-auth-verification-form__code"
          >
            <AuthSecondFactorInput
              v-model="stepUpForm.twoFactorCode"
              :busy="stepUpBusy"
              :error="codeError"
            />
          </el-form-item>
          <el-form-item v-if="requireImageCaptcha" label="图形验证码" prop="captchaCode">
            <div class="flex w-full gap-3">
              <el-input v-model.trim="stepUpForm.captchaCode" />
              <CaptchaImageButton
                :src="loginVerifyCodeImgData.imgBase64"
                @refresh="loadLoginVerifyCodeImgData"
              />
            </div>
          </el-form-item>
          <el-form-item v-if="requireTurnstile" label="人机验证" prop="turnstileToken">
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
          <div class="zf-btn-row flex flex-wrap justify-end gap-3">
            <el-button
              v-if="passkeyAvailable"
              :loading="passkeySubmitting"
              :disabled="submitting"
              @click="retryPasskeyStepUp"
            >
              <i-heroicons-finger-print class="mr-2 h-5 w-5" />
              使用 Passkey
            </el-button>
            <el-button :disabled="stepUpBusy" @click="resetStepUp">取消</el-button>
            <el-button
              native-type="submit"
              :type="unbinding ? 'danger' : 'primary'"
              class="zf-auth-verification-form__submit"
              :disabled="!submitting && stepUpDisabled"
              :loading="submitting"
            >
              {{ unbinding ? '确认解绑' : '验证并继续' }}
            </el-button>
          </div>
        </el-form>
      </section>
    </AccountVerificationStep>

    <template v-else-if="!$slots.summary && !loading && !dataLoading && !loadError">
      <div v-if="bindings.length" class="mb-4 divide-y divide-border-light">
        <ZSettingItem v-for="binding in bindings" :key="binding.id">
          <template #icon>
            <ImageSourceIcon v-if="binding.providerIcon" :icon="binding.providerIcon" :size="20" />
            <LinkIcon v-else class="h-5 w-5 text-zp" />
          </template>
          <template #title>
            {{ binding.providerName }}
            <span v-if="!binding.providerEnabled" class="ml-1 text-xs text-placeholder"
              >已停用</span
            >
          </template>
          <template #description>
            {{ accountLabel(binding) }} · 绑定于 {{ formatRelativeDay(binding.createdAt) }}
            <span v-if="binding.lastLoginAt">
              · 最近使用 {{ formatRelativeDay(binding.lastLoginAt) }}
            </span>
          </template>
          <template #action>
            <el-button
              v-if="passwordAllowed || passkeyAvailable"
              type="danger"
              text
              size="small"
              :disabled="stepUpBusy"
              @click="openUnbind(binding)"
              >解绑</el-button
            >
          </template>
        </ZSettingItem>
      </div>

      <ZEmptyState v-else illustration="account-binding" label="暂未绑定外部账号" />

      <el-dropdown
        v-if="availableProviders.length"
        :class="{ 'flex justify-center': !bindings.length }"
        :disabled="stepUpBusy"
        trigger="click"
        @command="openBind"
      >
        <el-button type="primary" :disabled="stepUpBusy" :icon="PlusIcon">绑定外部账号</el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              v-for="item in availableProviders"
              :key="item.provider"
              :command="item"
            >
              <ImageSourceIcon :icon="item.icon" :size="20" class="mr-2" />
              {{ item.name }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import type { InputInstance, FormInstance, FormRules } from 'element-plus'
import AccountVerificationStep from './AccountVerificationStep.vue'
import AuthSecondFactorInput from '~/components/auth/AuthSecondFactorInput.vue'
import useSecondFactorCode from '~/composables/auth/useSecondFactorCode'
import UnlinkIcon from '~icons/lucide/unlink'
import MessageBox from '~/components/messageBox/messageBox'
import { loadSsoLoginListReq } from '~/api/home/login'
import {
  listSsoBindingsReq,
  startSsoBindingReq,
  startSsoBindingWithPasskeyReq,
  startSsoPasskeyStepUpReq,
  unbindSsoBindingReq,
  unbindSsoBindingWithPasskeyReq,
} from '~/api/home/sso-account'
import { getPasskeyEnabledReq, listPasskeysReq } from '~/api/home/passkey'
import useLoginVerify from '~/composables/auth/useLoginVerify'
import useTurnstile from '~/composables/auth/useTurnstile'
import CaptchaImageButton from '~/components/auth/CaptchaImageButton.vue'
import AuthTurnstileField from '~/components/auth/AuthTurnstileField.vue'
import useStorageConfigStore from '~/stores/storage-config'
import { clearToken } from '~/utils/auth'
import { formatRelativeDay } from '~/utils'
import { getErrorMessage } from '~/utils/http-error'
import {
  convertAssertionResponse,
  getPasskey,
  getWebAuthnEnvironmentStatus,
} from '~/utils/webauthn'
import LinkIcon from '~icons/heroicons/link'
import PlusIcon from '~icons/heroicons/plus'

import { allowsLogin } from '~/utils/login-policy'
import type { SsoLoginItem as SsoProvider } from '~/types/auth'
import type { UserSsoBinding as SsoBinding } from '~/types/admin/user'

type PendingOperation =
  | { type: 'bind'; provider: string; label: string }
  | { type: 'unbind'; bindingId: number; label: string }

const slots = useSlots()
const props = withDefaults(
  defineProps<{
    active?: boolean
    username?: string
    hasPasskey?: boolean
  }>(),
  { active: true, username: '', hasPasskey: undefined }
)

const toast = useToast()
const storageConfigStore = useStorageConfigStore()
const canUse = (method: string) => allowsLogin(storageConfigStore.loginInfo.loginPolicy, method)
const passwordAllowed = computed(
  () => storageConfigStore.globalConfig.passwordLoginEnable !== false && canUse('password')
)
const loading = ref(false)
const submitting = ref(false)
const passkeySubmitting = ref(false)
const localPasskey = ref(false)
const passkeyAvailable = computed(
  () => canUse('passkey') && (props.hasPasskey ?? localPasskey.value)
)
const providers = ref<SsoProvider[]>([])
const bindings = ref<SsoBinding[]>([])
const stepUpVisible = ref(false)
const stepUpFormRef = ref<FormInstance>()
const passwordInputRef = ref<InputInstance>()
const focusPasswordInput = useInputAutofocus(
  () => passwordInputRef.value,
  () => stepUpVisible.value
)
const turnstileContainerRef = ref<HTMLElement>()
const pendingOperation = ref<PendingOperation>()
const currentUsername = computed(
  () => props.username?.trim() || storageConfigStore.loginInfo.username || ''
)
const unbinding = computed(() => pendingOperation.value?.type === 'unbind')
const verification = computed(() => {
  if (!stepUpVisible.value || !pendingOperation.value) return
  return {
    title: unbinding.value ? '解绑外部账号' : '绑定外部账号',
    subtitle: pendingOperation.value.label,
    icon: unbinding.value ? UnlinkIcon : LinkIcon,
  }
})
defineExpose({ verification })
const { code, codeError, codeComplete, codeRequested, resetCode, handleCodeError } =
  useSecondFactorCode()
const stepUpForm = reactive({
  username: '',
  password: '',
  twoFactorCode: code,
  captchaCode: '',
  captchaUUID: '',
  turnstileToken: '',
})

const {
  requireImageCaptcha,
  requireTwoFactor: modeRequiresCode,
  isLoginLocked,
  loginRetryAfterText,
  requireTurnstile,
  verifyFieldRules,
  turnstileSiteKey,
  loginVerifyCodeImgData,
  loadLoginVerifyMode,
  loadLoginVerifyCodeImgData,
  cleanup: cleanupVerify,
} = useLoginVerify(computed(() => stepUpForm.username))

const {
  turnstileToken,
  turnstileError,
  turnstileLoading,
  turnstileWidgetSize,
  renderTurnstile,
  resetTurnstile,
  retryTurnstile,
  cleanup: cleanupTurnstile,
} = useTurnstile(turnstileContainerRef)

const requireTwoFactor = computed(() => modeRequiresCode.value || codeRequested.value)
const stepUpBusy = computed(() => submitting.value || passkeySubmitting.value)
const stepUpDisabled = computed(
  () => stepUpBusy.value || isLoginLocked.value || (requireTwoFactor.value && !codeComplete.value)
)

const stepUpRules: FormRules = {
  password: [{ required: true, message: '请输入当前账号密码', trigger: ['blur', 'change'] }],
  ...verifyFieldRules,
}

const availableProviders = computed(() => {
  if (!passwordAllowed.value && !passkeyAvailable.value) return []
  const boundProviders = new Set(bindings.value.map((item) => item.provider))
  return providers.value.filter(
    (item) => canUse('sso:' + item.id) && !boundProviders.has(item.provider)
  )
})

watch(requireTwoFactor, (required) => {
  if (!required) resetCode()
})

watch(turnstileToken, (value) => {
  stepUpForm.turnstileToken = value
})

watch(
  [requireTurnstile, turnstileSiteKey, turnstileContainerRef],
  async ([required, siteKey, container]) => {
    if (!required || !siteKey || !container) return
    await nextTick()
    await renderTurnstile(siteKey)
  }
)

const dataLoading = ref(false)
const loadError = ref(false)
const loadData = async () => {
  dataLoading.value = true
  loadError.value = false
  try {
    const [providerRes, bindingRes] = await Promise.all([
      loadSsoLoginListReq(),
      listSsoBindingsReq(),
      loadPasskeyAvailability(),
    ])
    providers.value = Array.isArray(providerRes.data) ? providerRes.data : []
    bindings.value = Array.isArray(bindingRes.data) ? bindingRes.data : []
  } catch {
    loadError.value = true
  } finally {
    dataLoading.value = false
  }
}

const loadPasskeyAvailability = async () => {
  if (props.hasPasskey !== undefined) return
  if (!getWebAuthnEnvironmentStatus().available) {
    localPasskey.value = false
    return
  }
  try {
    const [enabledRes, passkeyRes] = await Promise.all([
      getPasskeyEnabledReq(),
      listPasskeysReq(false),
    ])
    localPasskey.value = enabledRes.data === true && (passkeyRes.data?.length || 0) > 0
  } catch {
    localPasskey.value = false
  }
}

const accountLabel = (binding: SsoBinding) => {
  return binding.displayName || binding.externalUsername || binding.maskedEmail || '外部账号'
}

const openBind = async (provider: SsoProvider) => {
  if (stepUpBusy.value) return
  pendingOperation.value = {
    type: 'bind',
    provider: provider.provider,
    label: provider.name || provider.provider,
  }
  await openStepUp()
}

const openUnbind = async (binding: SsoBinding) => {
  if (stepUpBusy.value) return
  try {
    await MessageBox.confirm(
      `确定要解绑 ${binding.providerName} 的外部账号吗？解绑后当前账号的现有会话将被撤销。`,
      '解绑外部账号',
      { confirmButtonText: '继续验证', cancelButtonText: '取消', type: 'warning' }
    )
    if (!props.active) return
    pendingOperation.value = {
      type: 'unbind',
      bindingId: binding.id,
      label: binding.providerName + ' · ' + accountLabel(binding),
    }
    await openStepUp()
  } catch (_error) {
    pendingOperation.value = undefined
  }
}

const openStepUp = async () => {
  if (passkeyAvailable.value && (await tryPasskeyStepUp())) return
  if (!props.active || !pendingOperation.value) return
  if (!passwordAllowed.value) return toast.warning('没有可用的本地验证方式，请联系管理员')
  await openPasswordStepUp()
}

const openPasswordStepUp = async () => {
  stepUpForm.username = currentUsername.value
  loading.value = true
  const operation = pendingOperation.value
  try {
    await loadLoginVerifyMode(stepUpForm.username, '')
    if (operation !== pendingOperation.value || !props.active) return
    stepUpVisible.value = true
  } catch {
    resetStepUp()
  } finally {
    loading.value = false
  }
  if (stepUpVisible.value && !slots.summary) void focusPasswordInput()
}

const tryPasskeyStepUp = async () => {
  const operation = pendingOperation.value
  if (!operation || stepUpBusy.value) return false
  passkeySubmitting.value = true
  try {
    const optionsResponse = await startSsoPasskeyStepUpReq()
    const options = optionsResponse.data
    if (operation !== pendingOperation.value) return false
    const credential = await getPasskey(options)
    if (operation !== pendingOperation.value) return false
    const request = {
      challenge: options.challenge,
      credentialJson: convertAssertionResponse(credential),
    }
    if (operation.type === 'bind') {
      const response = await startSsoBindingWithPasskeyReq(operation.provider, request)
      if (operation === pendingOperation.value) window.location.assign(response.data)
      return true
    }
    await unbindSsoBindingWithPasskeyReq(operation.bindingId, request)
    completeUnbind()
    return true
  } catch (error) {
    const message = getErrorMessage(error, 'Passkey 安全验证失败')
    if (message !== '操作被取消或超时') toast.error(message)
    return false
  } finally {
    passkeySubmitting.value = false
  }
}

const retryPasskeyStepUp = async () => {
  if (await tryPasskeyStepUp()) resetStepUp()
}

const completeUnbind = () => {
  toast.success('外部账号已解绑，请重新登录')
  clearToken()
  window.location.assign('/login')
}

const submitStepUp = async () => {
  const operation = pendingOperation.value
  if (!operation || stepUpDisabled.value) return
  stepUpForm.captchaUUID = loginVerifyCodeImgData.value.uuid || stepUpForm.captchaUUID
  const valid = await stepUpFormRef.value?.validate().catch(() => false)
  if (!valid || stepUpDisabled.value || operation !== pendingOperation.value) return
  submitting.value = true
  try {
    if (operation.type === 'bind') {
      const response = await startSsoBindingReq(operation.provider, { ...stepUpForm })
      if (operation === pendingOperation.value) window.location.assign(response.data)
      return
    }
    await unbindSsoBindingReq(operation.bindingId, { ...stepUpForm })
    completeUnbind()
  } catch (error) {
    if (operation !== pendingOperation.value) return
    if (!handleCodeError(error)) toast.error(getErrorMessage(error, '安全验证失败'))
    const hadCaptcha = requireImageCaptcha.value
    stepUpForm.captchaCode = ''
    await loadLoginVerifyMode(stepUpForm.username, stepUpForm.password).catch(() => {})
    if (hadCaptcha && requireImageCaptcha.value) await loadLoginVerifyCodeImgData().catch(() => {})
    await resetTurnstile()
  } finally {
    submitting.value = false
  }
}

const resetStepUp = () => {
  stepUpVisible.value = false
  stepUpForm.password = ''
  resetCode()
  stepUpForm.captchaCode = ''
  stepUpForm.captchaUUID = ''
  stepUpForm.turnstileToken = ''
  pendingOperation.value = undefined
  cleanupTurnstile()
}

watch(
  () => props.active,
  (active) => {
    if (active) void loadData()
    else resetStepUp()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  cleanupVerify()
  resetStepUp()
})
</script>
