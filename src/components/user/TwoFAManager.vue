<template>
  <div class="w-full">
    <ZEmptyState
      v-if="!twoFAStatus.configured"
      illustration="auth"
      compact
      label="暂未配置双因素认证"
    >
      <el-button class="mt-1" type="primary" :icon="PlusIcon" @click="handleEnable2FA">
        立即配置
      </el-button>
    </ZEmptyState>

    <div v-else class="mb-3">
      <div class="overflow-hidden rounded-zf-xl border transition-colors" :class="statusPanelClass">
        <div class="flex flex-col gap-4 px-4 py-4 sm:px-5">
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

          <div
            class="flex flex-col gap-2 border-t border-border-light pt-4 sm:flex-row sm:justify-end"
          >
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
    </div>

    <ZDialog
      v-model="bindDialogVisible"
      :auto-full-screen="false"
      title="绑定双因素认证"
      size="xs"
      append-to-body
      :show-footer="false"
      @opened="focusCodeInput"
    >
      <div class="text-center">
        <div class="mb-4 text-sm text-secondary">
          使用验证器 App 扫描二维码，或复制密钥手动添加。
        </div>
        <QrCodePreview
          class="mx-auto my-4 block h-56 w-56"
          :src="twoFAData.svg ?? ''"
          :alt="twoFAData?.qrcode"
          filename="two-fa-qrcode.png"
          @click="load2FAInfo"
        />
        <button
          type="button"
          class="mb-4 max-w-full break-all rounded-zf-sm text-placeholder transition-colors hover:text-regular focus-visible:outline focus-visible:outline-2 focus-visible:outline-zp"
          @click="copySecret"
        >
          {{ twoFAData.secret }}
        </button>
        <div class="flex justify-between space-x-2">
          <el-input
            ref="codeInputRef"
            v-model="twoFAData.code"
            placeholder="请输入验证器 App 中的验证码"
          />
          <el-button :loading="verifyLoading" type="primary" @click="verifyAndBind">
            验证并绑定
          </el-button>
        </div>
      </div>
    </ZDialog>
  </div>
</template>

<script setup lang="ts">
import type { InputInstance } from 'element-plus'
import { useInputAutofocus } from '~/composables/useInputAutofocus'

import QrCodePreview from '~/components/common/QrCodePreview.vue'
import MessageBox from '~/components/messageBox/messageBox'
import {
  get2FAStatusReq,
  setup2FAReq,
  verify2FAReq,
  toggle2FAReq,
  delete2FAReq,
} from '~/api/home/user-2fa'
import { copyToClipboard } from '~/utils'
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
const bindDialogVisible = ref(false)
const codeInputRef = ref<InputInstance>()
const focusCodeInput = useInputAutofocus(
  () => codeInputRef.value,
  () => bindDialogVisible.value
)
const verifyLoading = ref(false)
const actionLoading = ref<'' | 'toggle' | 'delete'>('')
interface TwoFAData {
  qrcode?: string
  secret?: string
  svg?: string
  code?: string
}

const twoFAData = ref<TwoFAData>({})

const statusTitle = computed(() =>
  twoFAStatus.value.enabled ? '当前验证器已启用' : '当前验证器已停用'
)
const statusBadgeText = computed(() => (twoFAStatus.value.enabled ? '生效中' : '已停用'))
const statusDescription = computed(() =>
  twoFAStatus.value.enabled
    ? '登录时需要输入验证器动态码。'
    : '验证器配置仍会保留，可随时重新启用，无需重新扫码绑定。'
)
const statusPanelClass = computed(() =>
  twoFAStatus.value.enabled ? 'zf-tone--success' : 'border-border-light bg-zf-tile'
)
const statusIconWrapperClass = computed(() =>
  twoFAStatus.value.enabled ? 'zf-icon-tile--success' : 'bg-surface text-placeholder'
)

const readErrorMessage = (error: unknown, fallback: string) =>
  error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
    ? error.message || fallback
    : fallback

const load2FAStatus = () => {
  get2FAStatusReq()
    .then((res) => {
      twoFAStatus.value = res.data || { configured: false, enabled: false }
    })
    .catch(() => {
      twoFAStatus.value = { configured: false, enabled: false }
    })
}

const load2FAInfo = async () => {
  const [res, renderers] = await Promise.all([setup2FAReq(), loadQrCodeRenderers()])
  twoFAData.value = res.data
  twoFAData.value.svg = svgToDataUri(
    renderers.rendererRect(
      renderers.encodeData({
        text: twoFAData.value.qrcode,
        correctLevel: 1,
        isSpace: false,
      })
    )
  )
}

const handleEnable2FA = async () => {
  await load2FAInfo()
  bindDialogVisible.value = true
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

const verifyAndBind = () => {
  if (!twoFAData.value.code) {
    toast.warning('请输入验证码')
    return
  }

  verifyLoading.value = true
  verify2FAReq(twoFAData.value)
    .then(() => {
      toast.success('双因素认证绑定成功')
      bindDialogVisible.value = false
      twoFAStatus.value = { configured: true, enabled: true }
      emit('change', true)
    })
    .finally(() => {
      verifyLoading.value = false
    })
}

watch(bindDialogVisible, (val) => {
  if (!val) {
    twoFAData.value = {}
  }
})

const copySecret = () => {
  copyToClipboard(twoFAData.value.secret ?? '', '密钥已复制')
}

watch(
  () => props.active,
  (val) => {
    if (val) {
      load2FAStatus()
    }
  },
  { immediate: true }
)
</script>
