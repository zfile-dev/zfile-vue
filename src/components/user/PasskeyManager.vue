<template>
  <div v-if="enabled" class="w-full">
    <ZEmptyState
      v-if="passkeyList.length === 0"
      illustration="auth"
      compact
      :label="webAuthnEnvironment.available ? '暂未绑定任何 Passkey' : '当前环境无法添加 Passkey'"
      :description="registrationHint"
    >
      <el-button
        v-if="webAuthnEnvironment.available"
        class="mt-1"
        type="primary"
        :icon="PlusIcon"
        :loading="passkeyRegistering"
        @click="handleAddPasskey"
      >
        添加 Passkey
      </el-button>
    </ZEmptyState>

    <template v-else>
      <p v-if="!webAuthnEnvironment.available" class="mb-3 text-sm text-warning">
        {{ registrationHint }}
      </p>
      <div class="mb-3 divide-y divide-border-light">
        <ZSettingItem v-for="passkey in passkeyList" :key="passkey.credentialId">
          <template #icon>
            <i-heroicons-finger-print class="h-5 w-5 text-zp" />
          </template>
          <template #title>{{ passkey.deviceName }}</template>
          <template #description>
            绑定于 {{ formatRelativeDay(passkey.createdAt) }}
            <span v-if="passkey.lastUsedAt">
              · 最近使用 {{ formatRelativeDay(passkey.lastUsedAt) }}
            </span>
          </template>
          <template #action>
            <el-button
              type="danger"
              size="small"
              text
              :icon="TrashIcon"
              @click="handleDeletePasskey(passkey)"
            >
              删除
            </el-button>
          </template>
        </ZSettingItem>
      </div>

      <el-button
        v-if="webAuthnEnvironment.available"
        type="primary"
        :icon="PlusIcon"
        :loading="passkeyRegistering"
        @click="handleAddPasskey"
      >
        添加 Passkey
      </el-button>
    </template>
  </div>
</template>

<script setup lang="ts">
import {
  listPasskeysReq,
  startPasskeyRegisterReq,
  finishPasskeyRegisterReq,
  deletePasskeyReq,
} from '~/api/home/passkey'
import type { PasskeyCredentialItem } from '~/api/home/passkey'
import {
  createPasskey,
  convertRegistrationResponse,
  getDefaultDeviceName,
  getWebAuthnEnvironmentStatus,
} from '~/utils/webauthn'
import { formatRelativeDay } from '~/utils'
import MessageBox from '~/components/messageBox/messageBox'
import { isAxiosError } from 'axios'
import { getErrorCode } from '~/utils/http-error'

import TrashIcon from '~icons/heroicons/trash'
import PlusIcon from '~icons/heroicons/plus'

const toast = useToast()
const props = defineProps({
  enabled: {
    type: Boolean,
    default: false,
  },
  active: {
    type: Boolean,
    default: true,
  },
})

const webAuthnEnvironment = getWebAuthnEnvironmentStatus()
const registrationHint =
  webAuthnEnvironment.issue === 'insecure-context'
    ? '请通过 HTTPS 域名访问，或在本机使用 localhost。'
    : webAuthnEnvironment.message
const passkeyList = ref<PasskeyCredentialItem[]>([])
const passkeyRegistering = ref(false)

const loadPasskeyList = () => {
  listPasskeysReq()
    .then((res) => {
      passkeyList.value = res.data || []
    })
    .catch(() => {
      passkeyList.value = []
    })
}

const handleAddPasskey = async () => {
  const environment = getWebAuthnEnvironmentStatus()
  if (!environment.available) {
    toast.warning(environment.message)
    return
  }

  passkeyRegistering.value = true
  try {
    const optionsRes = await startPasskeyRegisterReq()
    const options = optionsRes.data as unknown as Parameters<typeof createPasskey>[0]

    const { value: deviceName } = await MessageBox.prompt(
      '请为这个 Passkey 设置一个名称，方便后续识别',
      '添加 Passkey',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputValue: getDefaultDeviceName(),
        inputPlaceholder: '例如：MacBook Pro、iPhone 等',
        inputValidator: (val) => {
          if (!val || !val.trim()) {
            return '请输入设备名称'
          }
          if (val.length > 100) {
            return '名称不能超过 100 个字符'
          }
          return true
        },
      }
    )

    const credential = await createPasskey(options)

    await finishPasskeyRegisterReq({
      challenge: options.challenge,
      credentialJson: convertRegistrationResponse(credential),
      deviceName: deviceName.trim(),
    })

    toast.success('Passkey 添加成功')
    loadPasskeyList()
  } catch (error) {
    if (error === 'cancel') return
    if (isAxiosError(error) || getErrorCode(error)) {
      console.error('[PasskeyManager] 添加 Passkey 请求失败:', error)
      return
    }
    toast.error((error as Error).message || 'Passkey 添加失败')
  } finally {
    passkeyRegistering.value = false
  }
}

const handleDeletePasskey = async (passkey: PasskeyCredentialItem) => {
  try {
    await MessageBox.confirm(
      `确定要删除 "${passkey.deviceName}" 这个 Passkey 吗？删除后将无法使用该设备进行 Passkey 登录。`,
      '删除 Passkey',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning',
        danger: true,
      }
    )

    await deletePasskeyReq(passkey.credentialId)
    toast.success('Passkey 已删除')
    loadPasskeyList()
  } catch (error) {
    if (error !== 'cancel') {
      console.error('[PasskeyManager] 删除 Passkey 失败:', error)
    }
  }
}

const canLoadList = computed(() => props.enabled && props.active)
watch(
  () => canLoadList.value,
  (val) => {
    if (val) {
      loadPasskeyList()
    }
  },
  { immediate: true }
)
</script>
