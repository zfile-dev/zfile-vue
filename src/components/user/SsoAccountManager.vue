<template>
  <div class="w-full">
    <div v-if="loading" class="py-6 text-center text-sm text-secondary">正在加载外部账号绑定…</div>

    <template v-else>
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
        trigger="click"
        @command="openBind"
      >
        <el-button type="primary" :icon="PlusIcon">绑定外部账号</el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item
              v-for="item in availableProviders"
              :key="item.provider"
              :command="item.provider"
            >
              <ImageSourceIcon :icon="item.icon" :size="20" class="mr-2" />
              {{ item.name }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </template>

    <ZDialog
      v-model="stepUpVisible"
      size="sm"
      title="安全验证"
      :show-footer="false"
      @opened="focusPasswordInput"
      @closed="resetStepUp"
    >
      <div>
        <el-alert type="warning" :closable="false" show-icon class="mb-4">
          <template #title>
            绑定或解绑外部账号会改变登录凭证，请重新验证当前 ZFile 账号。
          </template>
        </el-alert>
        <el-form
          ref="stepUpFormRef"
          :model="stepUpForm"
          :rules="stepUpRules"
          label-position="top"
          class="zf-dialog-form"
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
              show-password
              autocomplete="current-password"
            />
          </el-form-item>
          <el-form-item v-if="requireTwoFactor" label="双因素动态码" prop="twoFactorCode">
            <el-input v-model.trim="stepUpForm.twoFactorCode" />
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
          <div class="flex justify-end gap-3">
            <el-button
              v-if="passkeyAvailable"
              :loading="passkeySubmitting"
              @click="retryPasskeyStepUp"
            >
              <i-heroicons-finger-print class="mr-1 h-4 w-4" />
              使用 Passkey
            </el-button>
            <el-button @click="stepUpVisible = false">取消</el-button>
            <el-button type="primary" native-type="submit" :loading="submitting">
              确认操作
            </el-button>
          </div>
        </el-form>
      </div>
    </ZDialog>
  </div>
</template>

<script setup lang="ts">
import { useInputAutofocus } from '~/composables/useInputAutofocus'
import type { InputInstance, FormInstance, FormRules } from 'element-plus'
import ZDialog from '~/components/common/dialog/ZDialog.vue'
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
interface SsoProvider {
  id: number
  provider: string
  name: string
  icon: string
}

interface SsoBinding {
  id: number
  provider: string
  providerName: string
  providerIcon: string
  externalUsername?: string
  maskedEmail?: string
  displayName?: string
  providerEnabled: boolean
  createdAt?: string
  lastLoginAt?: string
}

type PendingOperation = { type: 'bind'; provider: string } | { type: 'unbind'; bindingId: number }

const props = withDefaults(
  defineProps<{
    active?: boolean
    username?: string
  }>(),
  { active: true, username: '' }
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
const passkeyAvailable = ref(false)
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
const stepUpForm = reactive({
  username: '',
  password: '',
  twoFactorCode: '',
  captchaCode: '',
  captchaUUID: '',
  turnstileToken: '',
})

const {
  requireImageCaptcha,
  requireTwoFactor,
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

watch(turnstileToken, (value) => {
  stepUpForm.turnstileToken = value
})

watch([requireTurnstile, turnstileSiteKey, stepUpVisible], async ([required, siteKey, visible]) => {
  if (!required || !siteKey || !visible) return
  await nextTick()
  await renderTurnstile(siteKey)
})

const loadData = async () => {
  loading.value = true
  try {
    const [providerRes, bindingRes] = await Promise.all([
      loadSsoLoginListReq(),
      listSsoBindingsReq(),
      loadPasskeyAvailability(),
    ])
    providers.value = Array.isArray(providerRes.data) ? providerRes.data : []
    bindings.value = Array.isArray(bindingRes.data) ? bindingRes.data : []
  } finally {
    loading.value = false
  }
}

const loadPasskeyAvailability = async () => {
  if (!getWebAuthnEnvironmentStatus().available) {
    passkeyAvailable.value = false
    return
  }
  try {
    const [enabledRes, passkeyRes] = await Promise.all([
      getPasskeyEnabledReq(),
      listPasskeysReq(false),
    ])
    passkeyAvailable.value =
      canUse('passkey') && enabledRes.data === true && (passkeyRes.data?.length || 0) > 0
  } catch {
    passkeyAvailable.value = false
  }
}

const accountLabel = (binding: SsoBinding) => {
  return binding.displayName || binding.externalUsername || binding.maskedEmail || '外部账号'
}

const openBind = async (provider: string) => {
  pendingOperation.value = { type: 'bind', provider }
  await openStepUp()
}

const openUnbind = async (binding: SsoBinding) => {
  try {
    await MessageBox.confirm(
      `确定要解绑 ${binding.providerName} 的外部账号吗？解绑后当前账号的现有会话将被撤销。`,
      '解绑外部账号',
      { confirmButtonText: '继续验证', cancelButtonText: '取消', type: 'warning' }
    )
    pendingOperation.value = { type: 'unbind', bindingId: binding.id }
    await openStepUp()
  } catch (_error) {
    pendingOperation.value = undefined
  }
}

const openStepUp = async () => {
  if (passkeyAvailable.value && (await tryPasskeyStepUp())) return
  if (!passwordAllowed.value) return toast.warning('没有可用的本地验证方式，请联系管理员')
  await openPasswordStepUp()
}

const openPasswordStepUp = async () => {
  stepUpForm.username = currentUsername.value
  stepUpVisible.value = true
  await loadLoginVerifyMode(stepUpForm.username, '')
  stepUpForm.captchaUUID = loginVerifyCodeImgData.value.uuid || ''
}

const tryPasskeyStepUp = async () => {
  if (!pendingOperation.value || passkeySubmitting.value) return false
  passkeySubmitting.value = true
  try {
    const optionsResponse = await startSsoPasskeyStepUpReq()
    const options = optionsResponse.data
    const credential = await getPasskey(options)
    const request = {
      challenge: options.challenge,
      credentialJson: convertAssertionResponse(credential),
    }
    if (pendingOperation.value.type === 'bind') {
      const response = await startSsoBindingWithPasskeyReq(pendingOperation.value.provider, request)
      window.location.assign(response.data)
      return true
    }
    await unbindSsoBindingWithPasskeyReq(pendingOperation.value.bindingId, request)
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
  if (await tryPasskeyStepUp()) stepUpVisible.value = false
}

const completeUnbind = () => {
  toast.success('外部账号已解绑，请重新登录')
  clearToken()
  window.location.assign('/login')
}

const submitStepUp = async () => {
  stepUpForm.captchaUUID = loginVerifyCodeImgData.value.uuid || stepUpForm.captchaUUID
  const valid = await stepUpFormRef.value?.validate().catch(() => false)
  if (!valid || !pendingOperation.value) return
  submitting.value = true
  try {
    if (pendingOperation.value.type === 'bind') {
      const response = await startSsoBindingReq(pendingOperation.value.provider, { ...stepUpForm })
      window.location.assign(response.data)
      return
    }
    await unbindSsoBindingReq(pendingOperation.value.bindingId, { ...stepUpForm })
    completeUnbind()
  } catch (error) {
    toast.error(getErrorMessage(error, '安全验证失败'))
    await loadLoginVerifyMode(stepUpForm.username, stepUpForm.password)
    if (requireImageCaptcha.value) await loadLoginVerifyCodeImgData()
    await resetTurnstile()
  } finally {
    submitting.value = false
  }
}

const resetStepUp = () => {
  stepUpForm.password = ''
  stepUpForm.twoFactorCode = ''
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
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  cleanupVerify()
  cleanupTurnstile()
})
</script>
