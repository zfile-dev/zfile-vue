<template>
  <div data-admin-search-keywords="电子邮箱 邮箱绑定 邮箱登录">
    <AccountSecurityRow
      title="邮箱验证码登录"
      :configure="enabled === false ? '/admin/mail-setting#mail-email-login' : undefined"
      :status="status"
      :loading="loading"
      :error="!!error"
      :active="!!account?.email && !!account.emailVerified"
      :description="description"
    >
      <template #icon><i-heroicons-envelope class="h-5 w-5" /></template>
      <el-button v-if="error" @click="refresh">重试</el-button>
      <template v-else-if="account && !ldapManaged">
        <el-button
          :type="account.email && account.emailVerified ? 'default' : 'primary'"
          plain
          :disabled="busy"
          @click="dialog?.openDialog()"
          >{{
            account.email && account.emailVerified
              ? '换绑邮箱'
              : account.email || account.pendingEmail
                ? '验证邮箱'
                : '绑定邮箱'
          }}</el-button
        >
        <el-button v-if="account.email" type="danger" link :loading="busy" @click="unbind"
          >解绑</el-button
        >
      </template>
    </AccountSecurityRow>
    <EmailManagementDialog v-if="account && !ldapManaged" ref="dialog" @change="refresh" />
  </div>
</template>

<script setup lang="ts">
import { useRequest } from 'vue-request'
import { getEmailLoginConfigReq, getCurrentUserEmailReq, unbindEmailReq } from '~/api/home/user'
import EmailManagementDialog from '~/components/user/EmailManagementDialog.vue'
import MessageBox from '~/components/messageBox/messageBox'
import AccountSecurityRow from './AccountSecurityRow.vue'

const props = defineProps<{ entry: string; ldapManaged?: boolean; allowed: boolean }>()
const dialog = useTemplateRef<InstanceType<typeof EmailManagementDialog>>('dialog')
const toast = useToast()
const busy = ref(false)
const { data, loading, error, refresh } = useRequest(async () => {
  const { data: enabled } = await getEmailLoginConfigReq(props.entry)
  return { enabled, account: enabled ? (await getCurrentUserEmailReq()).data : undefined }
})
const enabled = computed(() => (!loading.value && !error.value ? data.value?.enabled : undefined))
const account = computed(() => (enabled.value ? data.value?.account : undefined))
const status = computed(() => {
  if (!account.value) return undefined
  if (account.value.email && account.value.emailVerified) return '已绑定'
  return account.value.email || account.value.pendingEmail ? '待验证' : '未绑定'
})
const description = computed(() => {
  if (enabled.value === false) return '在邮件设置中启用后，可绑定邮箱用于登录。'
  if (!account.value) return ''
  const email = account.value.email || account.value.pendingEmail
  const parts = [email?.replace(/^(.).*@/, '$1***@')]
  if (props.ldapManaged) parts.push('邮箱由 LDAP 管理。')
  if (!props.allowed) parts.push('当前登录策略未允许邮箱登录。')
  if (!email && !props.ldapManaged && props.allowed) return '绑定后可使用邮箱验证码登录。'
  return parts.filter(Boolean).join(' · ')
})
const unbind = async () => {
  const current = account.value
  if (!current?.email || busy.value) return
  const message = '解绑后将无法使用此邮箱登录或找回密码，已通过邮箱登录的会话将退出。'
  const options = { danger: true, confirmButtonText: '确认解绑' }
  let currentPassword: string | undefined
  if (current.hasPassword) {
    const result = await MessageBox.prompt(message, '解绑邮箱', {
      ...options,
      inputType: 'password',
      inputPlaceholder: '请输入当前密码',
      inputValidator: (value) => !!value || '请输入当前密码',
    }).catch(() => undefined)
    if (!result) return
    currentPassword = result.value
  } else {
    const confirmed = await MessageBox.confirm(message, '解绑邮箱', options).then(
      () => true,
      () => false
    )
    if (!confirmed) return
  }
  busy.value = true
  try {
    await unbindEmailReq({ email: current.email, currentPassword })
    toast.success('邮箱已解绑')
    refresh()
  } finally {
    busy.value = false
  }
}
</script>
