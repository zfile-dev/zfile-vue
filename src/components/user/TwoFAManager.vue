<template>
  <div class="w-full">
    <slot
      v-if="$slots.summary"
      name="summary"
      :status="twoFAStatus"
      :setup="load2FAInfo"
      :toggle="handleToggle2FA"
      :remove="handleDelete2FA"
      :setup-loading="setupLoading"
      :action-loading="actionLoading"
      :loading="statusLoading"
      :error="statusError"
      :retry="load2FAStatus"
    />
    <AccountVerificationStep
      v-if="verification"
      :dialog="!!$slots.summary"
      :verification="{ title: verification.title }"
      :busy="verifyLoading"
      @cancel="cancelSetup"
    >
      <section
        v-if="twoFAData"
        class="zf-account-verification"
        :class="{ 'zf-account-verification--steps': $slots.summary }"
        aria-label="绑定验证器"
      >
        <div class="zf-auth-setup mb-6 border-b border-border-light pb-5">
          <h3 v-if="$slots.summary" class="zf-auth-setup__step mb-4">
            <span>1</span>使用验证器扫码
          </h3>
          <div class="zf-auth-setup__instructions">
            <QrCodePreview
              class="zf-auth-setup__qr shrink-0 rounded-zf-md border border-border-light bg-white p-2"
              :src="twoFAData.svg"
              alt="验证器绑定二维码"
              filename="two-fa-qrcode.png"
            />
            <div class="min-w-0">
              <h4 v-if="!$slots.summary" class="font-semibold text-primary">使用验证器扫码</h4>
              <p v-if="$slots.summary" class="text-[13px] text-secondary">也可手动输入密钥</p>
              <p v-else class="mt-1 text-sm text-secondary">也可用密钥手动添加。</p>
              <div class="my-2 flex items-center gap-1.5">
                <code
                  class="select-all break-all text-regular"
                  :class="$slots.summary ? 'text-[13px]' : 'text-sm'"
                  >{{ twoFAData.secret }}</code
                >
                <ZCopyButton :text="twoFAData.secret" label="密钥" size="md" />
              </div>
              <el-button
                link
                type="primary"
                :disabled="verifyLoading"
                :loading="setupLoading"
                @click="load2FAInfo"
              >
                <i-heroicons-arrow-path
                  v-if="$slots.summary && !setupLoading"
                  class="mr-1 h-4 w-4"
                  aria-hidden="true"
                />
                刷新二维码
              </el-button>
            </div>
          </div>
        </div>
        <h3 v-if="$slots.summary" class="zf-auth-setup__step"><span>2</span>输入双因素动态码</h3>
        <el-form
          class="zf-auth-verification-form"
          :class="{ 'zf-auth-setup__form': $slots.summary }"
          label-position="top"
          size="large"
          @submit.prevent="verifyAndBind"
        >
          <p v-if="$slots.summary" class="mb-3 mt-1 text-[13px] leading-5 text-secondary">
            填写验证器中显示的 6 位数字。
          </p>
          <el-form-item
            :label="$slots.summary ? undefined : '双因素动态码'"
            class="zf-auth-verification-form__code"
          >
            <AuthSecondFactorInput
              v-model="code"
              :class="{ 'zf-auth-setup__digits': $slots.summary }"
              :busy="verifyLoading || setupLoading"
              :error="codeError"
              autofocus
            />
          </el-form-item>
          <div
            class="zf-btn-row gap-3"
            :class="$slots.summary ? 'grid grid-cols-[1fr_2fr]' : 'flex justify-end'"
          >
            <el-button :disabled="verifyLoading" @click="cancelSetup">取消</el-button>
            <el-button
              type="primary"
              class="zf-auth-verification-form__submit"
              native-type="submit"
              :loading="verifyLoading"
              :disabled="!codeComplete || setupLoading"
            >
              验证并绑定
            </el-button>
          </div>
        </el-form>
      </section>
    </AccountVerificationStep>
    <template v-else-if="!$slots.summary">
      <ZEmptyState
        v-if="!twoFAStatus.configured"
        illustration="auth"
        compact
        label="暂未配置双因素认证"
      >
        <el-button
          class="mt-1"
          type="primary"
          :icon="PlusIcon"
          :loading="setupLoading"
          @click="load2FAInfo"
        >
          立即配置
        </el-button>
      </ZEmptyState>

      <div v-else class="mb-3">
        <div class="flex flex-col gap-4">
          <div class="flex items-start gap-3">
            <div class="zf-icon-tile zf-icon-tile--base" :class="statusIconWrapperClass">
              <i-heroicons-shield-check class="h-5 w-5" aria-hidden="true" />
            </div>
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <p class="text-sm font-semibold text-primary">
                  {{ statusTitle }}
                </p>
                <ZStatusBadge :type="twoFAStatus.enabled ? 'success' : 'neutral'">
                  {{ statusBadgeText }}
                </ZStatusBadge>
              </div>
              <p class="text-sm leading-6 text-secondary">
                {{ statusDescription }}
              </p>
            </div>
          </div>

          <div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <template v-if="twoFAStatus.enabled">
              <el-button
                class="w-full sm:w-auto"
                :icon="PauseCircleIcon"
                :loading="actionLoading === 'toggle'"
                @click="handleToggle2FA(false)"
              >
                禁用验证
              </el-button>
              <el-button
                class="!ml-0 w-full sm:w-auto"
                type="danger"
                :icon="TrashIcon"
                :loading="actionLoading === 'delete'"
                @click="handleDelete2FA"
              >
                删除绑定
              </el-button>
            </template>
            <template v-else>
              <el-button
                class="w-full sm:w-auto"
                type="primary"
                :icon="PlayCircleIcon"
                :loading="actionLoading === 'toggle'"
                @click="handleToggle2FA(true)"
              >
                重新启用
              </el-button>
              <el-button
                class="!ml-0 w-full sm:w-auto"
                type="danger"
                :icon="TrashIcon"
                :loading="actionLoading === 'delete'"
                @click="handleDelete2FA"
              >
                删除绑定
              </el-button>
            </template>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import AccountVerificationStep from './AccountVerificationStep.vue'
import AuthSecondFactorInput from '~/components/auth/AuthSecondFactorInput.vue'
import useSecondFactorCode from '~/composables/auth/useSecondFactorCode'
import PhoneIcon from '~icons/lucide/smartphone'

import QrCodePreview from '~/components/common/QrCodePreview.vue'
import MessageBox from '~/components/messageBox/messageBox'
import {
  get2FAStatusReq,
  setup2FAReq,
  verify2FAReq,
  toggle2FAReq,
  delete2FAReq,
} from '~/api/home/user-2fa'
import { getErrorMessage } from '~/utils/http-error'
import { loadQrCodeRenderers } from '~/utils/qrCodeStyleRenderer'
import { svgToDataUri } from '~/utils/svg-data-uri'

import TrashIcon from '~icons/heroicons/trash'
import PlusIcon from '~icons/heroicons/plus'
import PauseCircleIcon from '~icons/heroicons/pause-circle'
import PlayCircleIcon from '~icons/heroicons/play-circle'

const toast = useToast()
const props = defineProps({
  active: {
    type: Boolean,
    default: true,
  },
})

const emit = defineEmits<{
  change: [enabled: boolean]
}>()

const twoFAStatus = ref({ configured: false, enabled: false })
const setupLoading = ref(false)
const { code, codeError, codeComplete, resetCode, handleCodeError } = useSecondFactorCode()
const twoFAData = ref<{ secret: string; svg: string }>()
const verification = computed(() =>
  twoFAData.value ? { title: '绑定验证器', icon: PhoneIcon } : undefined
)
defineExpose({ verification })

let setupRequest = 0
const verifyLoading = ref(false)
const actionLoading = ref<'' | 'toggle' | 'delete'>('')
const statusTitle = computed(() =>
  twoFAStatus.value.enabled ? '当前验证器已启用' : '当前验证器已停用'
)
const statusBadgeText = computed(() => (twoFAStatus.value.enabled ? '生效中' : '已停用'))
const statusDescription = computed(() =>
  twoFAStatus.value.enabled
    ? '登录时需要输入验证器动态码。'
    : '验证器配置仍会保留，可随时重新启用，无需重新扫码绑定。'
)
const statusIconWrapperClass = computed(() =>
  twoFAStatus.value.enabled ? 'zf-icon-tile--success' : 'bg-surface text-placeholder'
)

const readErrorMessage = (error: unknown, fallback: string) =>
  error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
    ? error.message || fallback
    : fallback

const statusLoading = ref(false)
const statusError = ref(false)
const load2FAStatus = () => {
  statusLoading.value = true
  statusError.value = false
  get2FAStatusReq()
    .then((res) => {
      twoFAStatus.value = res.data || { configured: false, enabled: false }
    })
    .catch(() => {
      statusError.value = true
    })
    .finally(() => {
      statusLoading.value = false
    })
}

const cancelSetup = () => {
  setupRequest++
  twoFAData.value = undefined
  setupLoading.value = false
  resetCode()
}

const load2FAInfo = async () => {
  if (setupLoading.value || verifyLoading.value) return
  const request = ++setupRequest
  setupLoading.value = true
  try {
    const [res, renderers] = await Promise.all([setup2FAReq(), loadQrCodeRenderers()])
    if (request !== setupRequest) return
    const svg = renderers.rendererRect(
      renderers.encodeData({ text: res.data.qrcode, correctLevel: 1, isSpace: false })
    )
    resetCode()
    twoFAData.value = { secret: res.data.secret, svg: svgToDataUri(svg) }
  } catch (error) {
    if (request === setupRequest) toast.error(getErrorMessage(error, '获取验证器二维码失败'))
  } finally {
    if (request === setupRequest) setupLoading.value = false
  }
}

const handleToggle2FA = async (enabled: boolean) => {
  if (actionLoading.value) {
    return
  }

  try {
    const message = enabled
      ? '确定要启用双因素认证吗？'
      : '确定要禁用双因素认证吗？禁用后登录时将不再需要输入验证码，但可以随时重新启用。'
    const title = enabled ? '启用双因素认证' : '禁用双因素认证'

    await MessageBox.confirm(message, title, {
      confirmButtonText: enabled ? '启用' : '禁用',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch (error) {
    if (error !== 'cancel') {
      toast.error(readErrorMessage(error, '操作失败'))
    }
    return
  }

  actionLoading.value = 'toggle'
  try {
    await toggle2FAReq(enabled)
    toast.success(enabled ? '双因素认证已启用' : '双因素认证已禁用')
    twoFAStatus.value.enabled = enabled
    emit('change', enabled)
  } catch (error) {
    console.error('[TwoFAManager] 切换双因素认证失败:', error)
  } finally {
    actionLoading.value = ''
  }
}

const handleDelete2FA = async () => {
  if (actionLoading.value) {
    return
  }

  try {
    await MessageBox.confirm(
      '确定要删除双因素认证配置吗？删除后需要重新扫码绑定。',
      '删除双因素认证',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning',
        danger: true,
      }
    )
  } catch (error) {
    if (error !== 'cancel') {
      toast.error(readErrorMessage(error, '删除失败'))
    }
    return
  }

  actionLoading.value = 'delete'
  try {
    await delete2FAReq()
    toast.success('双因素认证配置已删除')
    twoFAStatus.value = { configured: false, enabled: false }
    emit('change', false)
  } catch (error) {
    console.error('[TwoFAManager] 删除双因素认证配置失败:', error)
  } finally {
    actionLoading.value = ''
  }
}

const verifyAndBind = async () => {
  const setup = twoFAData.value
  if (!setup || setupLoading.value || verifyLoading.value || !codeComplete.value) return
  verifyLoading.value = true
  try {
    await verify2FAReq({ secret: setup.secret, code: code.value })
    toast.success('双因素认证绑定成功')
    cancelSetup()
    twoFAStatus.value = { configured: true, enabled: true }
    emit('change', true)
  } catch (error) {
    if (twoFAData.value === setup && !handleCodeError(error)) {
      toast.error(getErrorMessage(error, '绑定验证器失败'))
    }
  } finally {
    verifyLoading.value = false
  }
}

watch(
  () => props.active,
  (val) => {
    if (val) {
      load2FAStatus()
    } else {
      cancelSetup()
    }
  },
  { immediate: true }
)
onBeforeUnmount(cancelSetup)
</script>

<style scoped>
.zf-auth-setup {
  container-type: inline-size;
}

.zf-account-verification--steps {
  max-width: 376px;
}

.zf-auth-setup__step {
  @apply flex items-center gap-3 text-[15px] font-semibold text-primary;
}

.zf-auth-setup__step span {
  @apply grid h-6 w-6 place-items-center rounded-full bg-zp/10 text-xs text-zp;
}

.zf-account-verification--steps .zf-auth-setup__instructions,
.zf-auth-setup__form {
  @apply ml-9;
}

.zf-auth-setup__form .el-form-item.zf-auth-verification-form__code {
  --el-form-item-margin-bottom: 26px;
}

.zf-auth-setup__digits {
  --zf-otp-digit: 48px;
  --zf-otp-gap: 11px;
}

.zf-auth-setup__instructions {
  @apply flex items-center gap-5;
}

.zf-auth-setup__qr {
  width: 144px;
  aspect-ratio: 1;
}

@container (min-width: 376px) {
  .zf-account-verification:not(.zf-account-verification--steps) .zf-auth-setup__qr {
    width: 168px;
  }
}

@container (max-width: 319px) {
  .zf-account-verification:not(.zf-account-verification--steps) .zf-auth-setup__instructions {
    @apply flex-col gap-3 text-center;
  }
}

@container (max-width: 359px) {
  .zf-account-verification--steps .zf-auth-setup__instructions {
    @apply gap-3;
  }

  .zf-account-verification--steps .zf-auth-setup__qr {
    width: 128px;
  }
}

@container (max-width: 299px) {
  .zf-account-verification--steps .zf-auth-setup__instructions {
    @apply flex-col items-start;
  }
}
</style>
