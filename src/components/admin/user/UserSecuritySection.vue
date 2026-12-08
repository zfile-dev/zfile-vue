<template>
  <div v-if="!loaded" v-loading="!failed" class="zf-user-security__placeholder">
    <AdminSettingRow
      v-if="failed"
      title="安全凭证"
      description="加载失败，请检查网络后重试"
      control-width="auto"
    >
      <el-button size="default" @click="loadData">重试</el-button>
    </AdminSettingRow>
  </div>
  <template v-else>
    <AdminSettingRow title="双因素认证" :description="twoFaDescription" control-width="auto">
      <el-button
        v-if="twoFaStatus.configured"
        type="danger"
        plain
        size="default"
        :loading="deleting2FA"
        @click="handleDelete2FA"
      >
        移除
      </el-button>
    </AdminSettingRow>

    <AdminSettingRow
      v-if="passkeyList.length === 0"
      title="Passkey"
      description="暂无绑定的 Passkey"
      control-width="auto"
    />
    <AdminSettingRow
      v-for="passkey in passkeyList"
      :key="passkey.credentialId"
      title="Passkey"
      control-width="auto"
    >
      <template #description>
        {{ passkey.deviceName }} · 绑定于 {{ formatRelativeDay(passkey.createdAt) }}
        <span v-if="passkey.lastUsedAt">
          · 最近使用 {{ formatRelativeDay(passkey.lastUsedAt) }}
        </span>
      </template>
      <el-button
        type="danger"
        plain
        size="default"
        :loading="deletingPasskeyId === passkey.credentialId"
        :aria-label="`移除 Passkey ${passkey.deviceName}`"
        @click="handleDeletePasskey(passkey)"
      >
        移除
      </el-button>
    </AdminSettingRow>

    <AdminSettingRow
      v-if="ssoBindings.length === 0"
      title="OAuth2 / OIDC 账号"
      description="暂无外部账号绑定"
      control-width="auto"
    />
    <AdminSettingRow
      v-for="binding in ssoBindings"
      :key="binding.id"
      title="OAuth2 / OIDC 账号"
      control-width="auto"
    >
      <template #description>
        <span class="inline-flex items-center gap-1.5 align-middle">
          <ImageSourceIcon v-if="binding.providerIcon" :icon="binding.providerIcon" :size="14" />
          {{ binding.providerName }}
        </span>
        ·
        {{ binding.displayName || binding.externalUsername || binding.maskedEmail || '外部账号' }}
        · 绑定于 {{ formatRelativeDay(binding.createdAt) }}
        <span v-if="binding.lastLoginAt">
          · 最近使用 {{ formatRelativeDay(binding.lastLoginAt) }}
        </span>
      </template>
      <el-button
        type="danger"
        plain
        size="default"
        :loading="deletingSsoBindingId === binding.id"
        @click="handleDeleteSsoBinding(binding)"
      >
        强制解绑
      </el-button>
    </AdminSettingRow>
  </template>
</template>

<script setup lang="ts">
import {
  getUser2FAStatusReq,
  getUserPasskeyListReq,
  deleteUser2FAReq,
  deleteUserPasskeyReq,
  getUserSsoBindingsReq,
  deleteUserSsoBindingReq,
} from '~/api/admin/admin-user'
import MessageBox from '~/components/messageBox/messageBox'
import { formatRelativeDay } from '~/utils'
import AdminSettingRow from '~/components/admin/shared/AdminSettingRow.vue'
import type { UserSecuritySummary } from '~/types/admin/user-edit'

const toast = useToast()

interface PasskeyItem {
  credentialId: string
  deviceName: string
  createdAt?: string
  lastUsedAt?: string
}

interface SsoBindingItem {
  id: number
  providerName: string
  providerIcon?: string
  externalUsername?: string
  maskedEmail?: string
  displayName?: string
  createdAt?: string
  lastLoginAt?: string
}

const props = defineProps<{
  userId: number | string
}>()

const emit = defineEmits<{
  summary: [value: UserSecuritySummary]
}>()

const twoFaStatus = ref<{ configured: boolean; enabled: boolean }>({
  configured: false,
  enabled: false,
})
const passkeyList = ref<PasskeyItem[]>([])
const ssoBindings = ref<SsoBindingItem[]>([])
const deleting2FA = ref(false)
const deletingPasskeyId = ref('')
const deletingSsoBindingId = ref<number>()
const loaded = ref(false)
const failed = ref(false)
let latestLoadId = 0

const twoFaDescription = computed(() => {
  if (twoFaStatus.value.enabled) return '登录时需要输入验证器动态码'
  if (twoFaStatus.value.configured) return '已配置，当前未启用'
  return '用户还没有绑定验证器'
})

watch(
  () => ({
    loaded: loaded.value,
    failed: failed.value,
    twoFaEnabled: twoFaStatus.value.enabled,
    twoFaConfigured: twoFaStatus.value.configured,
    passkeyCount: passkeyList.value.length,
    ssoCount: ssoBindings.value.length,
  }),
  (value) => emit('summary', value),
  { immediate: true }
)

const resetState = () => {
  twoFaStatus.value = { configured: false, enabled: false }
  passkeyList.value = []
  ssoBindings.value = []
}

const loadData = async () => {
  const loadId = ++latestLoadId
  resetState()
  loaded.value = false
  failed.value = false
  try {
    const [twoFaRes, passkeyRes, ssoRes] = await Promise.all([
      getUser2FAStatusReq(props.userId),
      getUserPasskeyListReq(props.userId),
      getUserSsoBindingsReq(props.userId),
    ])
    if (loadId !== latestLoadId) return
    const data = twoFaRes.data
    if (typeof data === 'boolean') {
      twoFaStatus.value = { configured: data, enabled: data }
    } else if (data && typeof data === 'object') {
      twoFaStatus.value = {
        configured: !!(data.configured || data.enabled),
        enabled: !!data.enabled,
      }
    }
    passkeyList.value = Array.isArray(passkeyRes.data) ? passkeyRes.data : []
    ssoBindings.value = Array.isArray(ssoRes.data) ? ssoRes.data : []
    loaded.value = true
  } catch (_error) {
    if (loadId !== latestLoadId) return
    resetState()
    failed.value = true
  }
}

const handleDelete2FA = async () => {
  try {
    await MessageBox.confirm(
      '移除后立即生效，该用户下次登录只需要密码，可以在个人设置里重新绑定。',
      '移除双因素认证？',
      { confirmButtonText: '移除', cancelButtonText: '取消', type: 'warning', danger: true }
    )
    deleting2FA.value = true
    await deleteUser2FAReq(props.userId)
    toast.success('已移除该用户的双因素认证')
    twoFaStatus.value = { configured: false, enabled: false }
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('[UserSecuritySection] 删除用户双因素认证失败:', error)
    }
  } finally {
    deleting2FA.value = false
  }
}

const handleDeletePasskey = async (passkey: PasskeyItem) => {
  try {
    await MessageBox.confirm(
      '移除后立即生效，这台设备将不能再用 Passkey 登录。',
      `移除 Passkey「${passkey.deviceName}」？`,
      {
        confirmButtonText: '移除',
        cancelButtonText: '取消',
        type: 'warning',
        danger: true,
      }
    )
    deletingPasskeyId.value = passkey.credentialId
    await deleteUserPasskeyReq(props.userId, passkey.credentialId)
    toast.success('Passkey 已移除')
    passkeyList.value = passkeyList.value.filter((p) => p.credentialId !== passkey.credentialId)
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('[UserSecuritySection] 删除用户 Passkey 失败:', error)
    }
  } finally {
    deletingPasskeyId.value = ''
  }
}

const handleDeleteSsoBinding = async (binding: SsoBindingItem) => {
  try {
    await MessageBox.confirm(
      `确定要强制解绑 ${binding.providerName} 的外部账号吗？该用户的现有登录会话将全部撤销。`,
      '强制解绑外部账号',
      { confirmButtonText: '强制解绑', cancelButtonText: '取消', type: 'warning', danger: true }
    )
    deletingSsoBindingId.value = binding.id
    await deleteUserSsoBindingReq(props.userId, binding.id)
    toast.success('外部账号已解绑')
    ssoBindings.value = ssoBindings.value.filter((item) => item.id !== binding.id)
  } catch (error) {
    if (error !== 'cancel' && error !== 'close') {
      console.error('[UserSecuritySection] 解绑用户外部账号失败:', error)
    }
  } finally {
    deletingSsoBindingId.value = undefined
  }
}

watch(
  () => props.userId,
  (val) => {
    if (!val) {
      latestLoadId += 1
      resetState()
      return
    }
    loadData()
  },
  { immediate: true }
)
</script>

<style scoped>
.zf-user-security__placeholder {
  @apply min-h-[4.5rem];
}
</style>
